import type {FC} from 'react';
import type {Instrument} from '#/features/catalog/data/instruments';

import {KeyValueList} from '#/components/common/key-value-list';
import {
  capitalize,
  formatBattery,
  formatUnit,
  formatWeight,
} from '#/utils/format';

type InstrumentFactsProps = Readonly<{instrument: Instrument}>;

export const InstrumentFacts: FC<InstrumentFactsProps> = ({instrument}) => {
  const {measure, operatingC, environments} = instrument;

  return (
    <KeyValueList
      items={[
        {
          label: 'Resolution',
          value: formatUnit(measure.resolution, measure.unit),
        },
        {label: 'Accuracy', value: measure.accuracy},
        {label: 'Used in', value: capitalize(environments.join(', '))},
        {label: 'Weight', value: formatWeight(instrument.weightGrams)},
        {label: 'Power', value: formatBattery(instrument.batteryHours)},
        {label: 'Works from', value: `${operatingC[0]} to ${operatingC[1]} °C`},
        {label: 'Protection', value: instrument.ipRating},
      ]}
    />
  );
};
