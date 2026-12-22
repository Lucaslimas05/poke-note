import {
  useController,
  type Control,
  type FieldPathByValue,
  type FieldValues,
} from 'react-hook-form';

import { TextField, type TextFieldProps } from '@/components/TextField/TextField';

type FormTextFieldProps<Values extends FieldValues, Output> = Omit<
  TextFieldProps,
  'value' | 'onChangeText' | 'onBlur' | 'error' | 'ref'
> & {
  control: Control<Values, unknown, Output>;
  name: FieldPathByValue<Values, string>;
};

/** TextField ligado ao React Hook Form: valor, erro e foco no primeiro campo inválido. */
export function FormTextField<Values extends FieldValues, Output>({
  control,
  name,
  ...rest
}: FormTextFieldProps<Values, Output>) {
  const {
    field: { ref, value, onChange, onBlur },
    fieldState,
  } = useController({ control, name });

  return (
    <TextField
      {...rest}
      ref={ref}
      value={value}
      onChangeText={onChange}
      onBlur={onBlur}
      error={fieldState.error?.message}
    />
  );
}
