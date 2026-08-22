import { Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

// Guideline sizes are based on standard ~5" screen mobile device
const guidelineBaseWidth = 350;
const guidelineBaseHeight = 680;

// scale: for width, paddingHorizontal, marginHorizontal
export const scale = (size: number) => (width / guidelineBaseWidth) * size;

// verticalScale: for height, paddingVertical, marginVertical
export const verticalScale = (size: number) => (height / guidelineBaseHeight) * size;

// moderateScale: for fonts. Applies a factor (default 0.5) so it doesn't scale linearly (prevents huge fonts on tablets)
export const moderateScale = (size: number, factor = 0.5) => size + (scale(size) - size) * factor;

// screen widths/heights
export const screenWidth = width;
export const screenHeight = height;
