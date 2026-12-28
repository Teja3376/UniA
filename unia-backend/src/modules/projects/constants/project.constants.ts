export const ENVIRONMENT_TYPES = ['development', 'staging', 'production'] as const;
export type EnvironmentType = (typeof ENVIRONMENT_TYPES)[number];

export const SAFETY_MODES = ['inspect', 'interactive'] as const;
export type SafetyMode = (typeof SAFETY_MODES)[number];

export const PRIORITIES = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const STEP_ACTIONS = ['goto', 'click', 'fill', 'expect_text', 'expect_url', 'expect_visible'] as const;
export type StepAction = (typeof STEP_ACTIONS)[number];

// Steps that can change data on the tested site; blocked under safe inspection.
export const INTERACTIVE_STEPS: readonly StepAction[] = ['click', 'fill'];

export interface TestStep {
  action: StepAction;
  // What to act on: the visible name of a button or link, or the label of a field.
  target?: string;
  value?: string;
}
