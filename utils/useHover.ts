import { Platform } from 'react-native';
import { useState, useCallback } from 'react';

export const isWeb = Platform.OS === 'web';
export const supportsHover = isWeb;

// Enhanced useHover hook with platform check
export const useHover = () => {
  const [isHovered, setIsHovered] = useState(false);

  const onMouseEnter = useCallback(() => {
    if (supportsHover) {
      setIsHovered(true);
    }
  }, []);

  const onMouseLeave = useCallback(() => {
    if (supportsHover) {
      setIsHovered(false);
    }
  }, []);

  return {
    isHovered: supportsHover ? isHovered : false,
    onMouseEnter,
    onMouseLeave,
  };
};