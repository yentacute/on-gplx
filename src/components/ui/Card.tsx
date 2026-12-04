import { View, type ViewProps } from 'react-native';

/** White rounded card with the soft design shadow. */
export const Card = ({ className = '', ...rest }: ViewProps & { className?: string }) => (
  <View {...rest} className={`rounded-card bg-white shadow-card ${className}`} />
);
