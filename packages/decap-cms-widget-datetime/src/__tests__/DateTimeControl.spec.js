import { useState } from 'react';
import { render, fireEvent } from '@testing-library/react';
import dayjs from 'dayjs';

import DateTimeControl from '../DateTimeControl';

function setup(propsOverrides = {}) {
  const props = {
    forID: 'test-datetime',
    onChange: jest.fn(),
    classNameWrapper: 'classNameWrapper',
    setActiveStyle: jest.fn(),
    setInactiveStyle: jest.fn(),
    value: '',
    t: key => key,
    isDisabled: false,
    field: {
      get: jest.fn().mockReturnValue('DD.MM.YYYY'),
    },
    ...propsOverrides,
  };

  const utils = render(<DateTimeControl {...props} />);
  const input = utils.getByTestId('test-datetime');
  const nowButton = utils.getByTestId('now-button');
  const clearButton = utils.getByTestId('clear-button');

  return {
    ...utils,
    props,
    input,
    nowButton,
    clearButton,
  };
}

function ControlledDateTime({ field, initialValue }) {
  const [value, setValue] = useState(initialValue);

  return (
    <DateTimeControl
      forID="controlled-datetime"
      onChange={setValue}
      classNameWrapper="classNameWrapper"
      setActiveStyle={jest.fn()}
      setInactiveStyle={jest.fn()}
      value={value}
      t={key => key}
      isDisabled={false}
      field={field}
    />
  );
}

describe('DateTimeControl', () => {
  const mockDate = '2025-01-01T12:00:00.000Z';

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.setSystemTime(new Date(mockDate));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('renders the component with input, now button, and clear button', () => {
    const { getByTestId } = setup();
    expect(getByTestId('test-datetime')).toBeInTheDocument();
    expect(getByTestId('now-button')).toBeInTheDocument();
    expect(getByTestId('clear-button')).toBeInTheDocument();
  });

  test('set value to current date if now button is clicked', () => {
    const { nowButton, props } = setup();
    fireEvent.click(nowButton);
    expect(props.onChange).toHaveBeenCalledWith(dayjs().format('DD.MM.YYYY'));
  });

  test('set value to empty string if clear button is clicked', () => {
    const { clearButton, props } = setup({ value: '1970-01-01' });
    fireEvent.click(clearButton);
    expect(props.onChange).toHaveBeenCalledWith('');
  });

  test('sets value in custom format (local timezone) when input value changes', () => {
    const { input, props } = setup({ field: new Map() });

    const testDate = '2024-03-15T10:30:00';

    fireEvent.change(input, { target: { value: testDate } });

    const expectedValue = dayjs(testDate).format('YYYY-MM-DDTHH:mm:ss.SSSZ');
    expect(props.onChange).toHaveBeenCalledWith(expectedValue);
  });

  test('sets value in custom format (UTC) when input value changes', () => {
    const { input, props } = setup({ field: new Map([['picker_utc', true]]) });

    const testDate = '2024-03-15T10:30:00';

    fireEvent.change(input, { target: { value: testDate } });

    const expectedValue = dayjs(testDate).format('YYYY-MM-DDTHH:mm:ss.SSS[Z]');
    expect(props.onChange).toHaveBeenCalledWith(expectedValue);
  });

  test('does not rewrite the year while it is being typed in a controlled date input', () => {
    const field = new Map([
      ['name', 'date'],
      ['format', 'YYYY-MM-DD'],
      ['time_format', false],
    ]);
    const { getByTestId } = render(<ControlledDateTime field={field} initialValue="2025-08-03" />);
    const input = getByTestId('controlled-datetime');

    fireEvent.focus(input);
    for (const value of ['0002-08-03', '0020-08-03', '0202-08-03', '2026-08-03']) {
      fireEvent.change(input, { target: { value } });
      expect(input).toHaveValue(value);
    }
    fireEvent.blur(input);

    expect(input).toHaveValue('2026-08-03');
  });

  test('displays saved datetime with timezone offset in UTC when picker_utc is true', () => {
    const field = new Map([['picker_utc', true]]);

    const { input, unmount } = setup({ field, value: '2024-03-15T12:30:00.000+02:00' });
    expect(input).toHaveValue('2024-03-15T10:30');
    unmount();

    const { input: crossDayInput, unmount: unmountCrossDay } = setup({
      field,
      value: '2024-03-15T23:30:00.000-05:00',
    });
    expect(crossDayInput).toHaveValue('2024-03-16T04:30');
    unmountCrossDay();

    const { input: utcInput } = setup({ field, value: '2024-03-15T10:30:00.000Z' });
    expect(utcInput).toHaveValue('2024-03-15T10:30');
  });

  test('displays saved datetime with custom format containing Z in UTC when picker_utc is true', () => {
    const { input, unmount } = setup({
      field: new Map([
        ['picker_utc', true],
        ['format', 'DD.MM.YYYY HH:mm Z'],
      ]),
      value: '15.03.2024 12:30 +02:00',
    });
    expect(input).toHaveValue('2024-03-15T10:30');
    unmount();

    const { input: isoInput } = setup({
      field: new Map([
        ['picker_utc', true],
        ['format', 'YYYY-MM-DDTHH:mm:ssZ'],
      ]),
      value: '2024-03-15T12:30:00+02:00',
    });
    expect(isoInput).toHaveValue('2024-03-15T10:30');
  });

  test('displays and saves UTC time_format containing Z when picker_utc is true', () => {
    const { input, props } = setup({
      field: new Map([
        ['picker_utc', true],
        ['date_format', false],
        ['time_format', 'HH:mmZ'],
      ]),
      value: '12:30+02:00',
    });

    expect(input).toHaveValue('10:30');

    fireEvent.change(input, { target: { value: '11:45' } });
    expect(props.onChange).toHaveBeenCalledWith('11:45Z');
  });

  test('preserves ZZ offset token and bracketed Z literals when picker_utc is true', () => {
    const { input, props, unmount } = setup({
      field: new Map([
        ['picker_utc', true],
        ['format', 'YYYY-MM-DDTHH:mm:ssZZ'],
      ]),
      value: '2024-03-15T12:30:00+0200',
    });

    expect(input).toHaveValue('2024-03-15T10:30');

    fireEvent.change(input, { target: { value: '2024-03-15T11:45' } });
    expect(props.onChange).toHaveBeenCalledWith('2024-03-15T11:45:00+0000');
    unmount();

    const { input: literalInput, props: literalProps } = setup({
      field: new Map([
        ['picker_utc', true],
        ['format', 'YYYY-MM-DD [Zone] HH:mm'],
      ]),
    });

    fireEvent.change(literalInput, { target: { value: '2024-03-15T10:30' } });
    expect(literalProps.onChange).toHaveBeenCalledWith('2024-03-15 Zone 10:30');
  });

  test('does not shift UTC input across local DST gaps when picker_utc is true', () => {
    const { input, props } = setup({ field: new Map([['picker_utc', true]]) });

    fireEvent.change(input, { target: { value: '2024-03-10T02:30' } });
    expect(props.onChange).toHaveBeenLastCalledWith('2024-03-10T02:30:00.000Z');

    fireEvent.change(input, { target: { value: '2024-03-31T03:30' } });
    expect(props.onChange).toHaveBeenLastCalledWith('2024-03-31T03:30:00.000Z');
  });
});
