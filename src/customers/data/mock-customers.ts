export type Geo = {
  lat: number;
  lng: number;
};

export type DeviceOs = 'ANDROID' | 'LINUX';

export type Device = {
  id: number;
  iccid: string;
  imei: string;
  deviceModel: string;
  batteryType: string;
  batteryState: number;
  pendingBatteryType: string | null;
  isStolen: boolean;
  os: DeviceOs;
  firmwareVersion: string;
  geo: Geo[];
  createdAt: string;
  updatedAt: string;
};

export type CustomerWithDevices = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string | null;
  id_country: number | null;
  devices: Device[];
};

export type CustomerSeed = CustomerWithDevices & {
  password: string;
  role?: 'CUSTOMER' | 'MANAGER' | 'ADMIN';
};


export const MOCK_ADMIN: CustomerSeed = {
  id: 'cmrcrw1i400039wx9cjdni1v4',
  firstName: 'Yuri',
  lastName: 'Ivaniv',
  email: 'Yuri.Ivaniv@motocaddy.com',
  phoneNumber: null,
  id_country: null,
  password: 'Motocaddy2',
  role: 'ADMIN',
  devices: [],
};

export const MOCK_CUSTOMERS: CustomerSeed[] = [];