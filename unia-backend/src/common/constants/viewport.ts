export const VIEWPORTS = ['390', '768', '1440', 'n/a'] as const;

export type Viewport = (typeof VIEWPORTS)[number];

// Widths the layout check uses, in order.
export const LAYOUT_WIDTHS = [390, 768, 1440] as const;
