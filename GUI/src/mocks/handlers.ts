import { HttpResponse, http } from 'msw/http';

import { healthzStatusData } from './healthzStatus';
import { usersData } from './users';

const BASE_URL = import.meta.env.BASE_URL;

export const handlers = [
  http.get(BASE_URL + 'accounts/admins', () => HttpResponse.json(usersData, { status: 200 })),
  http.get(BASE_URL + 'health/components-status', () => HttpResponse.json(healthzStatusData)),
  http.post(BASE_URL + 'attachments/add', () => new HttpResponse(null, { status: 200 })),
];
