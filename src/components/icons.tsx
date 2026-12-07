import type { ReactNode, SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

function Icon({ children, ...svgProps }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...svgProps}
    >
      {children}
    </svg>
  );
}

export const ChevronDownIcon = (props: IconProps) => (
  <Icon {...props}><path d="m4.5 6.5 3.5 3.5 3.5-3.5" /></Icon>
);

export const PlusIcon = (props: IconProps) => (
  <Icon {...props}><path d="M8 3.5v9M3.5 8h9" /></Icon>
);

export const CheckIcon = (props: IconProps) => (
  <Icon {...props}><path d="m3.5 8.5 3 3 6-7" /></Icon>
);

export const PencilIcon = (props: IconProps) => (
  <Icon {...props}><path d="M10.5 3 13 5.5 6 12.5H3.5V10z" /></Icon>
);

export const TrashIcon = (props: IconProps) => (
  <Icon {...props}><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" /></Icon>
);

export const SidebarIcon = (props: IconProps) => (
  <Icon {...props}>
    <rect x="2.5" y="3" width="11" height="10" rx="1.5" />
    <path d="M6.5 3v10" />
  </Icon>
);

export const SunIcon = (props: IconProps) => (
  <Icon {...props}>
    <circle cx="8" cy="8" r="2.75" />
    <path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1 1M11.4 11.4l1 1M3.6 12.4l1-1M11.4 4.6l1-1" />
  </Icon>
);

export const MoonIcon = (props: IconProps) => (
  <Icon {...props}><path d="M13 9.5A5.5 5.5 0 0 1 6.5 3a5.5 5.5 0 1 0 6.5 6.5Z" /></Icon>
);

export const FolderIcon = (props: IconProps) => (
  <Icon {...props}><path d="M2.5 4.5a1 1 0 0 1 1-1h3l1.5 1.5h4.5a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1z" /></Icon>
);

export const PageIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M4 2.5h5l3 3V13a.5.5 0 0 1-.5.5h-7.5A.5.5 0 0 1 3.5 13V3a.5.5 0 0 1 .5-.5Z" />
    <path d="M9 2.5v3h3" />
  </Icon>
);

export const CloseIcon = (props: IconProps) => (
  <Icon {...props}><path d="m4.5 4.5 7 7M11.5 4.5l-7 7" /></Icon>
);

export const ChevronRightIcon = (props: IconProps) => (
  <Icon {...props}><path d="m6.5 4.5 3.5 3.5-3.5 3.5" /></Icon>
);

export const SettingsIcon = (props: IconProps) => (
  <Icon {...props}>
    <circle cx="8" cy="8" r="2" />
    <path d="M8 1.75v1.6M8 12.65v1.6M1.75 8h1.6M12.65 8h1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M3.6 12.4l1.1-1.1M11.3 4.7l1.1-1.1" />
  </Icon>
);
