import { useExtendUserSessionMutation } from '@buerokratt-ria/header';
import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

const api = axios.create({
  baseURL: import.meta.env.BASE_URL,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'Cache-Control': 'no-cache, no-store, must-revalidate',
  },
  withCredentials: true,
});

const apiDev = axios.create({
  baseURL: import.meta.env.REACT_APP_RUUTER_PRIVATE_API_URL,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'Cache-Control': 'no-cache, no-store, must-revalidate',
  },
  withCredentials: true,
});

const notificationApiDev = axios.create({
  baseURL: import.meta.env.REACT_APP_NOTIFICATION_NODE_URL,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'Cache-Control': 'no-cache, no-store, must-revalidate',
  },
  withCredentials: false,
});

const AxiosInterceptor = ({ children }) => {
  const { t } = useTranslation();
  const { mutateAsync: extendSession } = useExtendUserSessionMutation();
  const refreshPromise = useRef<Promise<unknown> | null>(null);

  useLayoutEffect(() => {
    const resInterceptor = (response: any) => {
      import.meta.env.DEBUG_ENABLED && console.debug(response);

      return response;
    };

    const errInterceptor = (error: any) => {
      import.meta.env.DEBUG_ENABLED && console.debug(error);

      const message = t('global.notificationErrorMsg');

      return Promise.reject(
        new Error(t(`errors.${error.response?.data?.response}`, { defaultValue: message }) ?? message),
      );
    };

    const handleUnauthorizedResponse = (client: AxiosInstance) => async (error: AxiosError) => {
      const config = error.config as (InternalAxiosRequestConfig & { _sessionRetried?: boolean }) | undefined;
      const responseBody = (error.response?.data as { response?: { code?: string } } | undefined)?.response;
      if (error.response?.status === 401 && responseBody?.code === 'REFRESH' && config && !config._sessionRetried) {
        config._sessionRetried = true;
        if (!refreshPromise.current) {
          refreshPromise.current = extendSession().finally(() => {
            refreshPromise.current = null;
          });
        }
        await refreshPromise.current;
        return client.request(config);
      }

      if (error.response?.status === 401 && responseBody?.code !== 'REFRESH') {
        window.location.href = import.meta.env.REACT_APP_CUSTOMER_SERVICE_LOGIN;
      }
      return Promise.reject(error);
    };

    const apiAuthInterceptor = api.interceptors.response.use(undefined, handleUnauthorizedResponse(api));
    const apiDevAuthInterceptor = apiDev.interceptors.response.use(undefined, handleUnauthorizedResponse(apiDev));
    const apiInterceptor = api.interceptors.response.use(resInterceptor, errInterceptor);
    const apiDevInterceptor = apiDev.interceptors.response.use(resInterceptor, errInterceptor);
    const notificationApiDevInterceptor = notificationApiDev.interceptors.response.use(resInterceptor, errInterceptor);

    return () => {
      api.interceptors.response.eject(apiInterceptor);
      api.interceptors.response.eject(apiAuthInterceptor);
      notificationApiDev.interceptors.response.eject(notificationApiDevInterceptor);
      apiDev.interceptors.response.eject(apiDevInterceptor);
      apiDev.interceptors.response.eject(apiDevAuthInterceptor);
    };
  }, [t, extendSession]);

  return children;
};

const handleRequestError = (error: AxiosError) => {
  import.meta.env.DEBUG_ENABLED && console.debug(error);
  return Promise.reject(new Error(error.message));
};

api.interceptors.request.use((axiosRequest) => axiosRequest, handleRequestError);

apiDev.interceptors.request.use((axiosRequest) => axiosRequest, handleRequestError);

notificationApiDev.interceptors.request.use((axiosRequest) => axiosRequest, handleRequestError);

export { api, apiDev, notificationApiDev, AxiosInterceptor };
