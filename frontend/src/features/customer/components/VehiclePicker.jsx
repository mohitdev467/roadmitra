import { VehicleIcon } from '@/components/common/ServiceIcon';
import { VEHICLES } from '@/config/constants';

/** Big tappable vehicle tiles; antd-form compatible (value / onChange). */
export default function VehiclePicker({ value, onChange }) {
  return (
    <div className="rm-vehicle-picker" role="radiogroup" aria-label="Vehicle type">
      {VEHICLES.map((v) => (
        <button
          type="button"
          key={v.value}
          role="radio"
          aria-checked={value === v.value}
          className={`rm-vehicle-tile ${value === v.value ? 'rm-vehicle-tile--active' : ''}`}
          onClick={() => onChange?.(v.value)}
        >
          <VehicleIcon type={v.value} size={28} />
          <span>{v.short}</span>
        </button>
      ))}
    </div>
  );
}
