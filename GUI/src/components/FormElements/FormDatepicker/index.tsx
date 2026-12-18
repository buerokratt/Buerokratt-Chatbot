import clsx from 'clsx';
import { Icon } from 'components';
import { et } from 'date-fns/locale';
import { forwardRef, useId } from 'react';
import ReactDatePicker, { registerLocale } from 'react-datepicker';
import { ControllerRenderProps } from 'react-hook-form';
import { MdChevronLeft, MdChevronRight, MdOutlineSchedule, MdOutlineToday } from 'react-icons/md';
import 'react-datepicker/dist/react-datepicker.css';
import './FormDatepicker.scss';

registerLocale('et-EE', et);

type FormDatepickerProps = ControllerRenderProps & {
  label: string;
  name: string;
  hideLabel?: boolean;
  disabled?: boolean;
  minTime?: Date;
  maxTime?: Date;
  placeholder?: string;
  timePicker?: boolean;
  direction?: 'row' | 'column';
};

const FormDatepicker = forwardRef<any, FormDatepickerProps>(
  (
    { label, name, hideLabel, maxTime, minTime, disabled, placeholder, timePicker, direction = 'column', ...rest },
    ref,
  ) => {
    const id = useId();
    const { value, onChange } = rest;

    const datepickerClasses = clsx('datepicker', disabled && 'datepicker--disabled');

    const minTimeDefault = new Date();
    minTimeDefault.setHours(0, 0, 0, 0);
    const maxTimeDefault = new Date();
    maxTimeDefault.setHours(23, 45, 0, 0);
    const validMinTime = minTime ? new Date(minTime) : minTimeDefault;
    const validMaxTime = maxTime ? new Date(maxTime) : maxTimeDefault;

    const handleChange = (date: Date | null) => {
      if (!date) {
        onChange(null);
        return;
      }

      if (timePicker) {
        if (date < validMinTime) {
          onChange(validMinTime);
        } else if (date > validMaxTime) {
          onChange(validMaxTime);
        } else {
          onChange(date);
        }
      } else {
        onChange(date);
      }
    };

    return (
      <div className={datepickerClasses}>
        {label && !hideLabel && (
          <label htmlFor={id} className="datepicker__label">
            {label}
          </label>
        )}
        <div className={direction === 'column' ? 'datepicker__wrapper_column' : 'datepicker__wrapper_row'}>
          <ReactDatePicker
            selected={new Date(value)}
            dateFormat={timePicker ? 'HH:mm:ss' : 'dd.MM.yyyy'}
            locale="et-EE"
            placeholderText={placeholder}
            previousMonthButtonLabel={<MdChevronLeft />}
            nextMonthButtonLabel={<MdChevronRight />}
            aria-label={hideLabel ? label : undefined}
            showTimeSelect={timePicker}
            showTimeSelectOnly={timePicker}
            timeIntervals={15}
            timeFormat="HH:mm:ss"
            timeInputLabel=""
            minTime={validMinTime}
            maxTime={validMaxTime}
            portalId="overlay-root"
            disabled={disabled}
            {...rest}
            onChange={handleChange}
          />
          <Icon
            icon={
              timePicker ? (
                <MdOutlineSchedule color="#5D6071" fontSize={20} />
              ) : (
                <MdOutlineToday color="#5D6071" fontSize={20} />
              )
            }
            size="medium"
          />
        </div>
      </div>
    );
  },
);

export default FormDatepicker;
