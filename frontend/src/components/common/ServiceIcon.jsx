import {
  TbAirConditioning,
  TbBatteryCharging,
  TbCar,
  TbCircleDashed,
  TbDroplet,
  TbEngine,
  TbGasStation,
  TbHandStop,
  TbKey,
  TbLink,
  TbMotorbike,
  TbSettings,
  TbTool,
  TbTruck,
  TbTruckDelivery,
  TbWash,
} from 'react-icons/tb';

const SERVICE_ICONS = {
  puncture: TbCircleDashed,
  battery: TbBatteryCharging,
  oil: TbDroplet,
  service: TbSettings,
  engine: TbEngine,
  tow: TbTruckDelivery,
  fuel: TbGasStation,
  key: TbKey,
  chain: TbLink,
  wash: TbWash,
  ac: TbAirConditioning,
  brake: TbHandStop,
  tool: TbTool,
};

const VEHICLE_ICONS = { BIKE: TbMotorbike, CAR: TbCar, AUTO: TbCar, TRUCK: TbTruck };

export function ServiceIcon({ name, size = 22, ...rest }) {
  const Icon = SERVICE_ICONS[name] ?? TbTool;
  return <Icon size={size} {...rest} />;
}

export function VehicleIcon({ type, size = 22, ...rest }) {
  const Icon = VEHICLE_ICONS[type] ?? TbCar;
  return <Icon size={size} {...rest} />;
}
