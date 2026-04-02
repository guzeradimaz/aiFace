import {useWindowDimensions} from 'react-native';

export function useLayout() {
  const {width, height} = useWindowDimensions();
  const isLandscape = width > height;
  const isTablet = Math.min(width, height) >= 600;
  const columns = isTablet ? (isLandscape ? 4 : 3) : 2;

  return {width, height, isLandscape, isTablet, columns};
}
