import React from 'react';

/**
 * Renders either a primitive/JSX icon node directly or instantiates a React/Lucide component reference.
 */
export function renderV2Icon(icon, size = 20, className = '') {
  if (!icon) return null;
  if (React.isValidElement(icon) || typeof icon === 'string' || typeof icon === 'number') {
    return icon;
  }
  if (typeof icon === 'function' || (typeof icon === 'object' && icon.$$typeof)) {
    const IconComp = icon;
    return <IconComp size={size} className={className} />;
  }
  return null;
}
