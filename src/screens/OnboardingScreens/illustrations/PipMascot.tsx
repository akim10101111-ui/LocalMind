import React from 'react';
import {SoRaLogo} from '../../../assets/icons';

export type PipMascotProps = {
  width?: number;
};

/** SoRa brand mark, retained as a small reusable illustration component. */
export const PipMascot: React.FC<PipMascotProps> = ({width = 66}) => (
  <SoRaLogo width={width} height={width} />
);
