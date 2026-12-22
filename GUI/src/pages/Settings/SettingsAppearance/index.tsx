import { useMutation } from '@tanstack/react-query';
import bykLogo from 'assets/logo-white.svg?url';
import { AxiosError } from 'axios';
import clsx from 'clsx';
import { Button, Card, FormInput, FormSelect, Icon, Switch, Track } from 'components';
import { motion } from 'framer-motion';
import withAuthorization from 'hoc/with-authorization';
import { useToast } from 'hooks/useToast';
import { FC, useEffect, useRef, useState } from 'react';
import { ChromePicker } from 'react-color';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import './SettingsAppearance.scss';
import { MdOutlinePalette } from 'react-icons/md';
import { WIDGET_TIMING_SECONDS_MAX, WIDGET_TIMING_SECONDS_MIN } from 'constants/config';
import { apiDev } from 'services/api';
import { ROLES } from 'utils/constants';

import DomainTabSelector from '../../../components/DomainTabSelector';
import DomainTransfer from '../../../components/DomainTransfer';
import { useDomainSelectionHandler } from '../../../hooks/useDomainSelectionHandler';
import { fetchConfigurationFromDomain } from '../../../services/configurations';
import useStore from '../../../store';
import { WidgetAppearance, WidgetAppearanceResponse } from '../../../types/widgetAppearance';

import { SelectOption } from 'types';

const variants = {
  initial: {
    y: 100,
  },
  animate: {
    y: 0,
  },
};

const SettingsAppearance: FC = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const hasRendered = useRef<boolean>();
  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<WidgetAppearance>();
  const [showPreview, setShowPreview] = useState(false);
  const [showColorPalette, setShowColorPalette] = useState(false);
  const [delayFinished, setDelayFinished] = useState(false);
  const multiDomainEnabled = import.meta.env.REACT_APP_ENABLE_MULTI_DOMAIN?.toLowerCase() === 'true';
  const [selectedDomains, setSelectedDomains] = useState<string[]>([]);
  const rawDomains = useStore((state) => state.allDomains);
  const allDomains: SelectOption[] = rawDomains.map((d) => ({ label: d.name, value: d.id }));

  useEffect(() => {
    if (multiDomainEnabled) {
      hasRendered.current = true;
      resetSettingsToDefault();
    } else {
      fetchData('none');
    }
  }, []);

  const fetchData = async (selectedDomain: string) => {
    try {
      const data: WidgetAppearanceResponse = await fetchConfigurationFromDomain<WidgetAppearanceResponse>(
        'configs/widget',
        selectedDomain,
      );

      const res = data.response;

      if (res.isWidgetActive === null) {
        resetSettingsToDefault();
        hasRendered.current = true;
        return;
      }

      reset({
        ...res,
        isWidgetActive: `${res.isWidgetActive}` === 'true',
        widgetAnimation: res.widgetAnimation?.length === 0 ? 'shockwave' : res.widgetAnimation,
      });

      hasRendered.current = true;
    } catch (error) {
      console.error('Failed to fetch appearance', error);
    }
  };

  const isWidgetActive = useWatch({
    control,
    name: 'isWidgetActive',
  });
  const widgetProactiveSeconds = useWatch({
    control,
    name: 'widgetProactiveSeconds',
  });
  const widgetBubbleMessageText = useWatch({
    control,
    name: 'widgetBubbleMessageText',
  });
  const widgetDisplayBubbleMessageSeconds = useWatch({
    control,
    name: 'widgetDisplayBubbleMessageSeconds',
  });
  const widgetColor = useWatch({ control, name: 'widgetColor' });
  const widgetAnimation = useWatch({ control, name: 'widgetAnimation' });

  const widgetConfigMutation = useMutation({
    mutationFn: (data: WidgetAppearance) => apiDev.post<WidgetAppearance>('configs/widget', data),
    onSuccess: () => {
      toast.open({
        type: 'success',
        title: t('global.notification'),
        message: t('toast.success.updateSuccess'),
      });
    },
    onError: (error: AxiosError) => {
      toast.open({
        type: 'error',
        title: t('global.notificationError'),
        message: error.message,
      });
    },
  });

  const colorComponentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleDocumentClick = (event: MouseEvent) => {
      handleClickOutside(event);
    };
    document.addEventListener('click', handleDocumentClick);

    return () => {
      document.removeEventListener('click', handleDocumentClick);
    };
  }, []);

  const handleClickOutside = (event: MouseEvent) => {
    if (colorComponentRef.current && !colorComponentRef.current.contains(event.target as Node)) {
      setShowColorPalette(false);
    }
  };

  const handleFormSubmit = handleSubmit((data) => {
    data.domainUUID = multiDomainEnabled ? selectedDomains : [];
    widgetConfigMutation.mutate(data);
  });

  const isTimingValid = (value: unknown) => {
    const seconds = Number(value);
    return Number.isFinite(seconds) && seconds >= WIDGET_TIMING_SECONDS_MIN && seconds <= WIDGET_TIMING_SECONDS_MAX;
  };
  const isPreviewTimingValid =
    isTimingValid(widgetProactiveSeconds) && isTimingValid(widgetDisplayBubbleMessageSeconds);

  useEffect(() => {
    if (showPreview && !isPreviewTimingValid) {
      setShowPreview(false);
      setDelayFinished(false);
      trigger(['widgetProactiveSeconds', 'widgetDisplayBubbleMessageSeconds']);
    }
  }, [showPreview, isPreviewTimingValid]);

  const handlePreview = async () => {
    if (!showPreview) {
      const isValid = await trigger(['widgetProactiveSeconds', 'widgetDisplayBubbleMessageSeconds']);
      if (!isValid) return;
    }

    setShowPreview((prevState) => {
      if (prevState) {
        setDelayFinished(false);
        return false;
      }

      setTimeout(() => {
        setDelayFinished(true);
      }, widgetDisplayBubbleMessageSeconds * 1000);

      return true;
    });
  };

  const resetSettingsToDefault = () => {
    reset({
      widgetProactiveSeconds: 2,
      widgetDisplayBubbleMessageSeconds: 2,
      widgetBubbleMessageText: '',
      widgetColor: '#27ff00',
      isWidgetActive: false,
      widgetAnimation: 'shockwave',
    });
  };

  const transferMutation = useMutation({
    mutationFn: (data: { sourceDomainUuid: string; targetDomainUuids: string[] }) =>
      apiDev.post('configs/transfer/widget', data),
    onSuccess: () => {
      toast.open({
        type: 'success',
        title: t('global.notification'),
        message: t('toast.success.updateSuccess'),
      });
    },
    onError: (error: AxiosError) => {
      toast.open({
        type: 'error',
        title: t('global.notificationError'),
        message: error.message,
      });
    },
  });

  const handleTransfer = (targetIds: string[]) => {
    transferMutation.mutate({ sourceDomainUuid: selectedDomains[0], targetDomainUuids: targetIds });
  };

  const handleDomainSelection = useDomainSelectionHandler(setSelectedDomains, fetchData, resetSettingsToDefault);

  const sourceDomainSelected = multiDomainEnabled && selectedDomains.length === 1;

  if (hasRendered.current === undefined) return <>Loading...</>;

  return (
    <div>
      <h1 style={{ paddingBottom: 16 }}>{t('settings.appearance.title')}</h1>

      <Card
        tabs={multiDomainEnabled && <DomainTabSelector onChange={handleDomainSelection} />}
        footer={
          <Track gap={8} justify="end">
            <Button disabled={(multiDomainEnabled && selectedDomains.length === 0) || false} onClick={handleFormSubmit}>
              {t('global.save')}
            </Button>
            <Button appearance="secondary" onClick={handlePreview}>
              {t('global.preview')}
            </Button>
          </Track>
        }
      >
        <Track gap={8} direction="vertical" align="left">
          <Track justify="between" align="center" style={{ width: '100%' }}>
            <div style={{ flex: 1 }}>
              <FormInput
                {...register('widgetProactiveSeconds', {
                  valueAsNumber: true,
                  min: { value: WIDGET_TIMING_SECONDS_MIN, message: t('settings.appearance.invalidTimingRange') },
                  max: { value: WIDGET_TIMING_SECONDS_MAX, message: t('settings.appearance.invalidTimingRange') },
                })}
                label={t('settings.appearance.widgetProactiveSeconds')}
                type="number"
                min={WIDGET_TIMING_SECONDS_MIN}
                max={WIDGET_TIMING_SECONDS_MAX}
                step={1}
              />
            </div>
            {sourceDomainSelected && (
              <DomainTransfer
                allDomains={allDomains}
                excludedDomainIds={selectedDomains}
                onTransfer={handleTransfer}
                isTransferring={transferMutation.isPending}
              />
            )}
          </Track>
          {errors.widgetProactiveSeconds && (
            <span style={{ color: '#f00' }}>{errors.widgetProactiveSeconds.message}</span>
          )}
          <Controller
            name="isWidgetActive"
            control={control}
            render={({ field }) => (
              <Switch
                onCheckedChange={field.onChange}
                label={t('settings.appearance.widgetBubbleMessageText')}
                checked={field.value}
                {...field}
              />
            )}
          />
          <div style={{ width: '100%' }}>
            <FormInput
              {...register('widgetDisplayBubbleMessageSeconds', {
                valueAsNumber: true,
                min: { value: WIDGET_TIMING_SECONDS_MIN, message: t('settings.appearance.invalidTimingRange') },
                max: { value: WIDGET_TIMING_SECONDS_MAX, message: t('settings.appearance.invalidTimingRange') },
              })}
              label={t('settings.appearance.widgetDisplayBubbleMessageSeconds')}
              type="number"
              min={WIDGET_TIMING_SECONDS_MIN}
              max={WIDGET_TIMING_SECONDS_MAX}
              step={1}
            />
            {errors.widgetDisplayBubbleMessageSeconds && (
              <span style={{ color: '#f00' }}>{errors.widgetDisplayBubbleMessageSeconds.message}</span>
            )}
          </div>
          <FormInput
            {...register('widgetBubbleMessageText')}
            label={t('settings.appearance.widgetBubbleMessageText')}
          />
          <div ref={colorComponentRef} style={{ width: '100%', position: 'relative' }}>
            <FormInput
              {...register('widgetColor')}
              readOnly={true}
              label={t('settings.appearance.widgetColor')}
              onClick={() => setShowColorPalette(!showColorPalette)}
            >
              {
                <div style={{ flexDirection: 'row' }}>
                  <button
                    style={{
                      position: 'absolute',
                      zIndex: '2',
                      right: '10px',
                      bottom: '95%',
                    }}
                    onClick={() => setShowColorPalette(!showColorPalette)}
                  >
                    <Icon icon={<MdOutlinePalette fontSize={20} color="rgba(0,0,0,0.54)" />} />
                  </button>
                  {showColorPalette && (
                    <div style={{ position: 'absolute', zIndex: '2' }}>
                      <ChromePicker
                        {...register('widgetColor')}
                        color={widgetColor}
                        onChange={(color) => setValue('widgetColor', color.hex)}
                      />
                    </div>
                  )}
                </div>
              }
            </FormInput>
          </div>
          <Controller
            name="widgetAnimation"
            control={control}
            render={({ field }) => (
              <FormSelect
                {...field}
                onSelectionChange={(selection) => field.onChange(selection?.value)}
                onOpen={() => setShowColorPalette(false)}
                label={t('settings.appearance.widgetAnimation')}
                defaultValue={field.value}
                options={[
                  { label: 'Shockwave', value: 'shockwave' },
                  { label: 'Jump', value: 'jump' },
                  { label: 'Wiggle', value: 'wiggle' },
                ]}
              />
            )}
          />
        </Track>
      </Card>

      {showPreview && isPreviewTimingValid && (
        <div className="profile__wrapper">
          <motion.div
            className={clsx(
              'profile',
              delayFinished && {
                'profile--shockwave': widgetAnimation === 'shockwave',
                'profile--jump': widgetAnimation === 'jump',
                'profile--wiggle': widgetAnimation === 'wiggle',
              },
            )}
            variants={variants}
            initial="initial"
            animate="animate"
            style={{
              animationIterationCount: widgetProactiveSeconds,
              backgroundColor: widgetColor,
            }}
          >
            <img src={bykLogo} alt="Buerokratt logo" width={45} />
          </motion.div>
          {isWidgetActive && (
            <div
              className={clsx('profile__greeting-message', {
                'profile__greeting-message--active': delayFinished,
              })}
            >
              {widgetBubbleMessageText}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default withAuthorization(SettingsAppearance, [ROLES.ROLE_ADMINISTRATOR]);
