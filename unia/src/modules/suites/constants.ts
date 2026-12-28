export const STEP_ACTIONS = [
  { value: 'goto', label: 'Open a page', example: '/orders', needs: 'value' },
  { value: 'click', label: 'Click', example: 'Name of a button or link', needs: 'target' },
  { value: 'fill', label: 'Fill a field', example: 'Label of the field', needs: 'both' },
  { value: 'expect_text', label: 'See the text', example: 'Order saved', needs: 'value' },
  { value: 'expect_visible', label: 'See the element', example: 'Name or label', needs: 'target' },
  { value: 'expect_url', label: 'Address contains', example: '/orders/', needs: 'value' },
] as const;
