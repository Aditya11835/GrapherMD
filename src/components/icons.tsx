// The app's icon set as small inline SVG components sharing one stroke style.
// Icons inherit the current text color and are hidden from screen readers.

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

export const UndoIcon = (props: IconProps) => (
  <Icon {...props}><path d="M5.5 4 2.75 6.75 5.5 9.5" /><path d="M3 6.75h6.25a3.5 3.5 0 0 1 0 7H7" /></Icon>
);

export const RedoIcon = (props: IconProps) => (
  <Icon {...props}><path d="m10.5 4 2.75 2.75L10.5 9.5" /><path d="M13 6.75H6.75a3.5 3.5 0 0 0 0 7H9" /></Icon>
);

export const SaveIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M3 2.75h7.5L13.25 5.5v7.75H2.75V2.75Z" />
    <path d="M5.25 2.75v3h4.5v-3M5 13.25V9.5h6v3.75" />
  </Icon>
);

export const ExpandIcon = (props: IconProps) => (
  <Icon {...props}><path d="M2.75 6V2.75H6M10 2.75h3.25V6M13.25 10v3.25H10M6 13.25H2.75V10" /></Icon>
);

export const ShrinkIcon = (props: IconProps) => (
  <Icon {...props}><path d="M6 2.75V6H2.75M13.25 6H10V2.75M10 13.25V10h3.25M2.75 10H6v3.25" /></Icon>
);

export const ExternalLinkIcon = (props: IconProps) => (
  <Icon {...props}><path d="M9.5 3.5h3v3M12.5 3.5 7.5 8.5M11 9.5v3H3.5V5h3" /></Icon>
);

export const UnlinkIcon = (props: IconProps) => (
  <Icon {...props}><path d="M6.5 9.5 5 11a2.1 2.1 0 0 1-3-3l1.5-1.5M9.5 6.5 11 5a2.1 2.1 0 0 1 3 3l-1.5 1.5M3 3l10 10" /></Icon>
);

export const NewPageIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M4 2.5h5l3 3V13a.5.5 0 0 1-.5.5h-7.5A.5.5 0 0 1 3.5 13V3a.5.5 0 0 1 .5-.5Z" />
    <path d="M8 7.25v4M6 9.25h4" />
  </Icon>
);

export const SortIcon = (props: IconProps) => (
  <Icon {...props}><path d="M5 3v10M2.75 10.75 5 13l2.25-2.25M11 13V3M8.75 5.25 11 3l2.25 2.25" /></Icon>
);

export const ExpandAllIcon = (props: IconProps) => (
  <Icon {...props}><path d="m5 6 3-3 3 3M5 10l3 3 3-3" /></Icon>
);

export const CollapseAllIcon = (props: IconProps) => (
  <Icon {...props}><path d="m5 3 3 3 3-3M5 13l3-3 3 3" /></Icon>
);

export const SearchIcon = (props: IconProps) => (
  <Icon {...props}><circle cx="7" cy="7" r="4.25" /><path d="m10.25 10.25 3 3" /></Icon>
);

export const PaletteIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M8 2.5a5.5 5.5 0 1 0 0 11c.8 0 1.2-.5 1.2-1.1 0-.7-.5-1-.5-1.6 0-.6.5-1 1.1-1h1.4a2.3 2.3 0 0 0 2.3-2.3c0-2.8-2.5-5-5.5-5Z" />
    <circle cx="5.25" cy="7" r=".6" fill="currentColor" stroke="none" />
    <circle cx="7.5" cy="5" r=".6" fill="currentColor" stroke="none" />
    <circle cx="10.25" cy="5.75" r=".6" fill="currentColor" stroke="none" />
  </Icon>
);

export const ArrowUpIcon = (props: IconProps) => (
  <Icon {...props}><path d="M8 13V3.5M4 7.5l4-4 4 4" /></Icon>
);

export const ArrowDownIcon = (props: IconProps) => (
  <Icon {...props}><path d="M8 3v9.5M4 8.5l4 4 4-4" /></Icon>
);

export const PaperclipIcon = (props: IconProps) => (
  <Icon {...props}><path d="m12.75 7.5-4.9 4.9a3 3 0 0 1-4.25-4.25l5.3-5.3a2 2 0 0 1 2.83 2.83l-5.3 5.3a1 1 0 0 1-1.42-1.41L9.9 4.6" /></Icon>
);

export const GripIcon = (props: IconProps) => (
  <Icon {...props}>
    <circle cx="6" cy="4" r=".9" fill="currentColor" stroke="none" />
    <circle cx="10" cy="4" r=".9" fill="currentColor" stroke="none" />
    <circle cx="6" cy="8" r=".9" fill="currentColor" stroke="none" />
    <circle cx="10" cy="8" r=".9" fill="currentColor" stroke="none" />
    <circle cx="6" cy="12" r=".9" fill="currentColor" stroke="none" />
    <circle cx="10" cy="12" r=".9" fill="currentColor" stroke="none" />
  </Icon>
);

export const CloudIcon = (props: IconProps) => (
  <Icon {...props}><path d="M4.75 12.5a3 3 0 0 1-.4-5.97 4 4 0 0 1 7.7-.78 3.4 3.4 0 0 1-.4 6.75Z" /></Icon>
);

export const InfoIcon = (props: IconProps) => (
  <Icon {...props}><circle cx="8" cy="8" r="6" /><path d="M8 7.25v3.5M8 5.1v.05" /></Icon>
);
