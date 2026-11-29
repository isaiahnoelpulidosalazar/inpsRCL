# insRCL

Zero-runtime-dependency React + TypeScript component library (`insrcl`) structured as an npm workspaces monorepo.

## Workspaces

- `packages/ui` (`insrcl`) — Publishable React + TypeScript component library with zero runtime dependencies and a single CSS entrypoint (`insrcl/styles.css`).
- `packages/docs` (`@insrcl/docs`) — Interactive documentation and consumer playground.

## Design Tokens, Theming, Hooks & Utilities

- `packages/ui/src/tokens/tokens.ts` — Light and dark design token scales (`colors`, `spacing`, `radii`, `shadows`, `zIndices`, `typography`) and `tokensToCssVariables`.
- `packages/ui/src/theme/ThemeProvider.tsx` — React `ThemeProvider`, `useTheme` hook, `mergeThemeTokens`, and `generateThemeStylesheet` supporting `light`, `dark`, and `system` modes, partial token overrides, configurable custom property prefixes (`--insrcl-*` default or `--ui-*`), and optional root document syncing (`applyToRoot`).
- `packages/ui/src/hooks/useControllableState.ts` — `useControllableState` hook managing both controlled (`value` + `onChange`) and uncontrolled (`defaultValue`) component state patterns with functional updaters.
- `packages/ui/src/hooks/useClickOutside.ts` — `useClickOutside` hook detecting outside pointer/mouse/click interactions against single or multiple refs with `enabled` toggles and listener cleanup.
- `packages/ui/src/hooks/useEscapeKey.ts` — `useEscapeKey` hook handling `Escape` key dismissal with `enabled` toggles, IME composition guards, `preventDefault`/`stopPropagation` options, and cleanup.
- `packages/ui/src/hooks/useFocusTrap.ts` — `useFocusTrap` hook and `getFocusableElements` helper cycling `Tab`/`Shift+Tab` inside a container and restoring focus on unmount or deactivation.
- `packages/ui/src/hooks/useDebounce.ts` — Generic `useDebounce` and `useDebouncedCallback` hooks delaying rapid updates with timer cleanup, `.cancel()`, and `.flush()`.
- `packages/ui/src/hooks/useThrottle.ts` — Generic `useThrottle` and `useThrottledCallback` hooks rate-limiting updates with `leading`/`trailing` options and cleanup.
- `packages/ui/src/hooks/useMediaQuery.ts` — SSR-safe `useMediaQuery` and `useBreakpoint` hooks powered by `useSyncExternalStore` and `matchMedia` with configurable fallback states.
- `packages/ui/src/hooks/useClipboard.ts` — `useClipboard` hook wrapping async `navigator.clipboard.writeText` with error state, manual `reset`, and configurable `copied` timeout reset.
- `packages/ui/src/hooks/useKeyboardShortcut.ts` — `useKeyboardShortcut` hook and shortcut parser/matcher helpers supporting `Ctrl`, `Meta`, `Alt`, `Shift`, and `Mod` modifiers plus editable-element ignore options.
- `packages/ui/src/hooks/useLockBodyScroll.ts` — `useLockBodyScroll` hook with per-document reference counting (`getBodyScrollLockCount`) and scrollbar gap compensation for nested modals and drawers.
- `packages/ui/src/hooks/useVirtualList.ts` — `useVirtualList` hook and `computeVirtualListLayout` helper computing visible start/end indices, overscan buffer, total height, item offsets, and `scrollToIndex`/`scrollToOffset` controls for fixed and variable row sizes.
- `packages/ui/src/hooks/useForm.ts` — Generic `useForm` hook managing field values, touched/dirty tracking, synchronous and race-safe asynchronous field/form validators, `getFieldProps`/`getFieldMeta` bindings, submit handling, and `reset`.
- `packages/ui/src/utils/cn.ts` — Zero-dependency class name combiner (`cn`) supporting strings, arrays, finite numbers, and conditional dictionaries.
- `packages/ui/src/utils/refs.ts` — `mergeRefs` and `assignRef` utilities combining internal and forwarded callback/object refs (with React 19 cleanup support).
- `packages/ui/src/primitives/styleProps.ts` — Polymorphic prop helpers and token CSS variable resolvers for spacing, sizing, colors, radii, and shadows.
- `packages/ui/src/primitives/Box.tsx` — Polymorphic `Box` layout primitive with `forwardRef`, token spacing/color/radius/shadow props, and scoped CSS styling.
- `packages/ui/src/primitives/Stack.tsx` — Polymorphic `Stack` flex primitive supporting `vertical`/`horizontal` directions, `gap`, `align`, `justify`, `wrap`, `inline`, `fullWidth`, and all `Box` token props.
- `packages/ui/src/primitives/Grid.tsx` — Polymorphic `Grid` and `GridItem` primitives with fixed/responsive breakpoint column templates, `minChildWidth` auto-fit layouts, `gap`/`rowGap`/`columnGap`, and span controls.
- `packages/ui/src/primitives/Container.tsx` — Polymorphic `Container` responsive primitive with max-width breakpoint scales (`xs`–`2xl`, `full`, `prose`), horizontal gutters, centering, and fluid mode.
- `packages/ui/src/primitives/Portal.tsx` — SSR-safe `Portal` primitive mounting children into `document.body` or a custom `Element`, `DocumentFragment`, `RefObject`, or getter container with `disabled` and `fallback` support.
- `packages/ui/src/primitives/VisuallyHidden.tsx` — Polymorphic `VisuallyHidden` screen-reader-only wrapper with `forwardRef` and optional `focusable` skip-link reveal behavior.
- `packages/ui/src/components/Typography/Heading.tsx` — Semantic polymorphic `Heading` (`<h1>`–`<h6>` via `level` 1–6) with font size/weight/leading/tracking tokens, `forwardRef`, and single/multi-line truncation.
- `packages/ui/src/components/Typography/Text.tsx` — Polymorphic `Text` body component (`<p>` default) with size/weight tokens, `muted` state, text decorations, `truncate`, and `lineClamp`.
- `packages/ui/src/components/Typography/Code.tsx` — Monospace `Code` component supporting inline `<code>` and `<pre><code>` `block` modes with `subtle`, `outline`, and `plain` variants.
- `packages/ui/src/components/Button/Button.tsx` — Accessible polymorphic `Button` component with `primary`, `secondary`, `outline`, `ghost`, and `danger` variants, `xs`–`lg` sizes, `iconOnly`/`fullWidth` modes, `leftIcon`/`rightIcon` slots, `loading`/`loadingText`/`spinner`/`spinnerPlacement` states, `aria-busy`/`aria-disabled` handling, and `forwardRef`.
- `packages/ui/src/components/Button/IconButton.tsx` — Polymorphic square `IconButton` requiring `aria-label` for accessibility, forwarding refs, and supporting all `Button` variants, sizes, and loading states.
- `packages/ui/src/components/Button/ButtonGroup.tsx` — Accessible `ButtonGroup` container supporting horizontal/vertical orientations, `attached` border/radius collapsing, context-propagated `variant`/`size`/`disabled` defaults, and WAI-ARIA roving Arrow/Home/End keyboard navigation.
- `packages/ui/src/components/Badge/Badge.tsx` — Polymorphic `Badge` component with `subtle`/`solid`/`outline` variants, semantic color tones, `sm`–`lg` sizes, `pill` borders, optional leading indicator dot, and icons.
- `packages/ui/src/components/Badge/Tag.tsx` — Polymorphic `Tag` label component with semantic tones, icons, disabled state, and an accessible `dismissible`/`onDismiss` button.
- `packages/ui/src/components/Badge/StatusDot.tsx` — Semantic `StatusDot` indicator supporting `online`/`offline`/`away`/`busy`/semantic tones, `sm`–`lg` sizes, optional `pulse` animation, visible labels, and accessible ARIA defaults.
- `packages/ui/src/components/Avatar/Avatar.tsx` — Polymorphic `Avatar` component with `src` image rendering, automatic image-error fallback to `getAvatarInitials` or custom `fallback`/default icon, `xs`–`xl` sizes, `circle`/`rounded`/`square` shapes, semantic tones, `ring`, and presence `status` indicator.
- `packages/ui/src/components/Card/Card.tsx` — Polymorphic `Card` compound component (`Card`, `CardHeader`, `CardBody`, `CardFooter`, plus `Card.Header`/`Card.Body`/`Card.Footer`) with `elevated`/`outlined`/`filled`/`ghost` variants, `none`–`xl` elevation levels, `hoverElevation`, `divided` sections, `selected`/`disabled` states, and keyboard-accessible `interactive` hover/focus support.
- `packages/ui/src/components/Feedback/Skeleton.tsx` — Polymorphic `Skeleton` shimmer placeholder supporting `text` (single and multi-line), `circle`, and `rect` shapes, configurable dimensions/radii, `animated` toggle with reduced-motion support, and optional `status` label announcements.
- `packages/ui/src/components/Feedback/ProgressBar.tsx` — Accessible `ProgressBar` component supporting determinate (`aria-valuenow`/`aria-valuetext`, clamped `min`/`max` ranges) and indeterminate modes, semantic tones, `xs`–`lg` sizes, `striped`/`animated` fills, and `aria-labelledby` label linking.
- `packages/ui/src/components/FormField/FormField.tsx` — Accessible `FormField` wrapper and `FormFieldContext`/`useFormField` connecting `<label>`, required indicator, helper hint, and `role="alert"` error message via generated `aria-describedby` and `aria-invalid` IDs.
- `packages/ui/src/components/Input/Input.tsx` — Accessible `Input` component supporting `sm`–`lg` sizes, `outline`/`filled`/`underline` variants, `invalid` state, joined `leftAddon`/`rightAddon` caps, inline `prefix`/`suffix` slots, `clearable` button, `FormField` integration, and `forwardRef`.
- `packages/ui/src/components/Textarea/Textarea.tsx` — Accessible `Textarea` component supporting `sm`–`lg` sizes, `outline`/`filled` variants, `autoResize` height adjustment, `maxLength` character counter with `aria-describedby` linking, configurable `resize` modes, `FormField` integration, and `forwardRef`.
- `packages/ui/src/components/Checkbox/Checkbox.tsx` — Accessible `Checkbox` and `CheckboxGroup` components supporting controlled/uncontrolled boolean and string-array states, `indeterminate` (`aria-checked="mixed"`) visuals, descriptions, `sm`–`lg` sizes, semantic tones, and `FormField` integration.
- `packages/ui/src/components/RadioGroup/RadioGroup.tsx` — Accessible `RadioGroup` and `RadioItem` components implementing WAI-ARIA `radiogroup`/`radio` roles, `ArrowUp`/`ArrowDown`/`ArrowLeft`/`ArrowRight`/`Home`/`End` roving `tabindex` navigation, controlled/uncontrolled selection, descriptions, `sm`–`lg` sizes, semantic tones, and `FormField` integration.
- `packages/ui/src/components/Switch/Switch.tsx` — Accessible `Switch` toggle component implementing `role="switch"`, `aria-checked`, keyboard `Space`/`Enter` toggling, `start`/`end` label placement and alignment, `sm`–`lg` sizes, semantic tones, and `FormField` integration.
- `packages/ui/src/components/Select/Select.tsx` — Accessible custom `Select` dropdown (`role="combobox"`) with `Portal`-mounted `listbox`, `ArrowUp`/`ArrowDown`/`Home`/`End`/`Enter`/`Escape` keyboard navigation, typeahead character matching, disabled option skipping, clearable state, and `FormField` integration.
- `packages/ui/src/components/Combobox/Combobox.tsx` & `packages/ui/src/components/Combobox/MultiSelect.tsx` — Accessible `Combobox` and `MultiSelect` components (`role="combobox"`, `aria-autocomplete="list"`) with search input filtering, `Portal`-mounted `listbox`, removable selected `Tag` pills, `Backspace` tag removal, `ArrowUp`/`ArrowDown`/`Home`/`End`/`Enter`/`Escape` navigation, single/multi modes, and `FormField` integration.
- `packages/ui/src/components/Slider/Slider.tsx` & `packages/ui/src/components/Slider/RangeSlider.tsx` — Accessible single-thumb `Slider` and dual-thumb `RangeSlider` components (`role="slider"`) supporting pointer/mouse dragging, decimal/integer step snapping, `min`/`max` bounds, `minStepsBetweenThumbs`, horizontal/vertical orientations, `Arrow`/`PageUp`/`PageDown`/`Home`/`End` keyboard adjustments, step marks, and `FormField` integration.
- `packages/ui/src/components/NumberInput/NumberInput.tsx` — Accessible `NumberInput` spinbutton component (`role="spinbutton"`) with `stacked`/`split`/`none` increment/decrement step buttons, `min`/`max` clamping, decimal precision formatting, `ArrowUp`/`ArrowDown`/`PageUp`/`PageDown`/`Home`/`End` keyboard adjustments, `sm`–`lg` sizes, `outline`/`filled`/`underline` variants, `prefix`/`suffix` slots, and `FormField` integration.
- `packages/ui/src/components/Modal/Modal.tsx` — Accessible `Modal` compound component (`Modal`, `ModalHeader`, `ModalBody`, `ModalFooter`, plus `Modal.Header`/`Modal.Body`/`Modal.Footer` and `ModalContext`/`useModalContext`) built with `Portal`, `useLockBodyScroll`, `useFocusTrap`, and `useEscapeKey` supporting nested Escape stacking, backdrop click guards, `dialog`/`alertdialog` roles, auto-linked `aria-labelledby`/`aria-describedby`, `xs`–`full` sizes, `center`/`top` placement, and `inside`/`outside` scroll behavior.
- `packages/ui/src/components/Drawer/Drawer.tsx` — Accessible `Drawer` / `SlideOver` compound component (`Drawer`, `DrawerHeader`, `DrawerBody`, `DrawerFooter`, `Drawer.Header`/`Drawer.Body`/`Drawer.Footer`, plus `SlideOver` aliases and `DrawerContext`/`useDrawerContext`) supporting `left`, `right`, `top`, and `bottom` placements, `xs`–`full` sizes, `Portal` mounting, `useLockBodyScroll`, `useFocusTrap`, `useEscapeKey` stacking, `showBackdrop` toggles, and backdrop click dismissal.
- `packages/ui/src/components/Popover/Popover.tsx` — Accessible `Popover` compound component (`Popover`, `PopoverTrigger`, `PopoverContent`, `PopoverHeader`, `PopoverBody`, `PopoverFooter`, `Popover.Trigger`/`Popover.Content`/`Popover.Header`/`Popover.Body`/`Popover.Footer`, plus `PopoverContext`/`usePopoverContext` and `computePopoverPosition`) supporting 12 trigger/anchor placements, viewport boundary flipping and cross-axis shifting, optional directional arrows, `matchAnchorWidth`, click-outside and `Escape` dismissal, `aria-expanded`/`aria-controls`/`aria-haspopup` states, and focus management.
- `packages/ui/src/components/Tooltip/Tooltip.tsx` — Accessible `Tooltip` component (`role="tooltip"`) supporting configurable hover/focus `openDelay`/`closeDelay`/`focusOpenDelay`/`focusCloseDelay` timers, `aria-describedby` merging and linkage, 12 placements with viewport boundary flipping/shifting, `dark`/`light`/`accent` variants, `sm`–`lg` sizes, directional arrows, WCAG hoverable `interactive` support, and `Escape` dismissal.
- `packages/ui/src/components/DropdownMenu/DropdownMenu.tsx` — Accessible `DropdownMenu` compound component (`DropdownMenu`, `MenuTrigger`, `MenuList`, `MenuItem`, `MenuSeparator`, `DropdownMenu.Trigger`/`List`/`Item`/`Separator`, plus `DropdownMenuContext`/`useDropdownMenuContext`) implementing WAI-ARIA `aria-haspopup="menu"`, `role="menu"`, `menuitem`/`menuitemcheckbox`/`menuitemradio` roles, `ArrowUp`/`ArrowDown`/`Home`/`End` and character typeahead navigation, disabled-item skipping, `Portal` mounting with viewport flipping, and `Escape`/`Tab`/click-outside dismissal.
- `packages/ui/src/components/Alert/Alert.tsx` & `packages/ui/src/components/Alert/Callout.tsx` — Accessible `Alert` banner (`role="alert"`) and inline `Callout` (`role="note"`) components supporting `info`, `success`, `warning`, and `error` statuses, `subtle`/`solid`/`outline`/`left-accent` variants, full-width `banner` and compact `inline` modes, custom `icon`/`actions` slots, and controlled/uncontrolled `dismissible` actions.
- `packages/ui/src/components/Toast/ToastProvider.tsx` & `packages/ui/src/components/Toast/ToastViewport.tsx` — Accessible `Toast` notification system (`ToastProvider`, `useToast` hook with `.info`/`.success`/`.warning`/`.error`/`.neutral` helpers, and `ToastViewport`) supporting FIFO queued notifications (`maxVisible`), auto-dismiss timers with hover/focus pause and resume, `update`/`dismiss`/`dismissAll`, `Portal` mounting with 6 placements, `role="status"`/`role="alert"` live regions, and manual/Escape close.
- `packages/ui/src/components/Tabs/Tabs.tsx` — Accessible `Tabs` compound component (`Tabs`, `TabList`, `Tab`, `TabPanels`, `TabPanel`, `Tabs.List`/`Tab`/`Panels`/`Panel`, plus `TabsContext`/`useTabsContext`) supporting `horizontal`/`vertical` orientations, `automatic`/`manual` activation modes, WAI-ARIA roving `tabindex` and Arrow/Home/End keyboard navigation, `line`/`enclosed`/`pills`/`soft` variants, `sm`–`lg` sizes, `fitted` layout, `keepMounted`/`lazyMount` panel lifecycle, and `forwardRef`.
- `packages/ui/src/components/Accordion/Accordion.tsx` — Accessible `Accordion` compound component (`Accordion`, `AccordionItem`, `AccordionTrigger`, `AccordionContent`, `Accordion.Item`/`Trigger`/`Content`, plus `AccordionContext`/`AccordionItemContext`) supporting `single` (`collapsible` toggle) and `multiple` modes, `bordered`/`separated`/`ghost`/`filled` variants, `sm`–`lg` sizes, `chevronPlacement`, `headerAs`, `keepMounted`, WAI-ARIA `ArrowUp`/`ArrowDown`/`Home`/`End` trigger navigation, and `forwardRef`.
- `packages/ui/src/components/Navigation/Breadcrumbs.tsx` & `packages/ui/src/components/Navigation/Pagination.tsx` — Accessible `Breadcrumbs` (`BreadcrumbItem`, declarative `items`, automatic `aria-current="page"`, ellipsis collapse/expand) and `Pagination` (`computePaginationRange`/`computePageCount`/`computePageRangeInfo`, ellipsis windows, `pageSizeOptions` selector, range info, first/last/prev/next controls).
- `packages/ui/src/components/DataTable/DataTable.tsx` — Generic typed `DataTable` component supporting custom cell renderers, multi-column sorting, global search and per-column filtering, single/multi row selection with contextual bulk actions, column resizing, sticky headers, integrated pagination, and skeleton/empty states.
- `packages/ui/src/components/CommandPalette/CommandPalette.tsx` — Accessible `CommandPalette` modal dialog triggered by `Cmd+K`/`Ctrl+K` with grouped commands, fuzzy subsequence matching and score ranking, highlighted match fragments, keyboard navigation, and empty-state customization.
- `packages/ui/src/components/DatePicker/DatePicker.tsx` & `packages/ui/src/components/DatePicker/DateRangePicker.tsx` — Accessible `DatePicker` and `DateRangePicker` components featuring calendar grids, month/year dropdowns, live hover range previews, `minDate`/`maxDate`/`isDateDisabled` constraints, ISO/formatted output, keyboard navigation, and `FormField` integration.
- `packages/ui/src/components/FileDropzone/FileDropzone.tsx` — Accessible `FileDropzone` component supporting drag-and-drop, native file-input fallback, MIME type/extension, byte size, file-count, and custom validation, live rejection alerts, and a removable file preview list with image thumbnails.
- `packages/ui/src/components/Stepper/Stepper.tsx` — Accessible `Stepper` / `Wizard` progress component (`Stepper`, `StepperStep`, `Stepper.Step`, `Wizard`, `StepperContext`/`useStepperContext`) supporting horizontal (`right`/`bottom` labels) and vertical orientations, `completed`/`active`/`error`/`upcoming` states, clickable and `linear` step navigation, Arrow/Home/End keyboard navigation, and optional wizard step panels.

## Storybook CSF3 Stories (`packages/docs/src/stories/`)

- `packages/docs/src/stories/storyTypes.ts` — Zero-dependency Storybook CSF3 TypeScript definitions (`Meta`, `StoryObj`, `Decorator`, `ArgTypes`, `StoryContext`).
- `packages/docs/src/stories/Tokens.stories.tsx` — CSF3 stories for semantic light/dark color palettes, typography scales, spacing/radii/shadows, and interactive `ThemeProvider` overrides.
- `packages/docs/src/stories/LayoutPrimitives.stories.tsx` — CSF3 stories for `Box`, `Stack`, `Grid`/`GridItem`, `Container`, `Portal`, and `VisuallyHidden`.
- `packages/docs/src/stories/Display.stories.tsx` — CSF3 stories for `Heading`, `Text`, `Code`, `Button`, `IconButton`, `ButtonGroup`, `Badge`, `Tag`, `StatusDot`, `Avatar`, `Card`, `Skeleton`, and `ProgressBar`.
- `packages/docs/src/stories/FormControls.stories.tsx` — CSF3 stories for `FormField`, `Input`, `Textarea`, `Checkbox`/`CheckboxGroup`, `RadioGroup`/`RadioItem`, `Switch`, `Select`, `Combobox`, `MultiSelect`, `Slider`, `RangeSlider`, `NumberInput`, and `useForm`.
- `packages/docs/src/stories/Overlays.stories.tsx` — CSF3 stories for `Modal`, `Drawer`/`SlideOver`, `Popover`, `Tooltip`, and `DropdownMenu`.
- `packages/docs/src/stories/Navigation.stories.tsx` — CSF3 stories for `Tabs`, `Accordion`, `Breadcrumbs`, `Pagination`, and `Stepper`/`Wizard`.
- `packages/docs/src/stories/Toast.stories.tsx` — CSF3 stories for `Alert`, `Callout`, and interactive `ToastProvider`/`useToast`/`ToastViewport` notifications.
- `packages/docs/src/stories/DataTable.stories.tsx` — CSF3 stories for typed `DataTable` sorting, filtering, selection, bulk actions, resizing, sticky header, pagination, and loading/empty states.
- `packages/docs/src/stories/CommandPalette.stories.tsx` — CSF3 stories for `CommandPalette` grouped commands, `Cmd+K`/`Ctrl+K` shortcut, fuzzy search, and empty states.
- `packages/docs/src/stories/DatePicker.stories.tsx` — CSF3 stories for `DatePicker` and `DateRangePicker` calendar grids, constraints, dual-month previews, and `FormField` integration.
- `packages/docs/src/stories/FileDropzone.stories.tsx` — CSF3 stories for `FileDropzone` drag-and-drop, MIME/size/count/custom validation, previews, and `FormField` states.
- `packages/docs/src/stories/index.ts` — Barrel exports for CSF3 story modules and types.

## Tooling, Testing & CI

- `.github/workflows/ci.yml` — GitHub Actions CI pipeline running `npm install`, `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run build:ui`, and `npm run build` on every push and pull request.
- `eslint.config.js` — ESLint flat configuration enforcing `@eslint/js`, `typescript-eslint`, and `eslint-plugin-react-hooks` rules.
- `.prettierrc` & `.prettierignore` — Consistent code formatting across TypeScript, JavaScript, CSS, JSON, and Markdown.
- `tsconfig.base.json` — Shared strict compiler baseline (`target: "ES2022"`, `jsx: "react-jsx"`, `strict: true`, `verbatimModuleSyntax: true`, `noUnusedLocals`, `noUnusedParameters`).
- `packages/ui/tsconfig.json` — Extends `tsconfig.base.json` and emits `.d.ts` and `.d.ts.map` declarations into `packages/ui/dist`.
- `packages/ui/vite.config.ts` — Vite library mode build with `vite-plugin-dts` and externalized `react` / `react-dom` (`dist/index.js`, `dist/index.cjs`, `dist/styles.css`, `dist/index.d.ts`).
- `packages/ui/vitest.config.ts` & `packages/ui/tests/setup.ts` — Vitest (`jsdom` environment) + React Testing Library (`@testing-library/jest-dom/vitest`) test suite.
- `packages/ui/tests/hooks-state.test.tsx` — Consolidated unit test suite covering `useControllableState`, `useDebounce`, `useThrottle`, `useClipboard`, `useMediaQuery`, and `useBreakpoint`.
- `packages/ui/tests/hooks-dom.test.tsx` — Consolidated unit test suite covering `useClickOutside`, `useEscapeKey`, `useFocusTrap`, `useKeyboardShortcut`, `useLockBodyScroll`, and `useVirtualList`.
- `packages/ui/tests/useForm.test.tsx` — Unit and integration test suite covering `useForm` field values, dirty/touched state, sync/async validation, submit lifecycle, reset, and `insrcl` form control integration.
- `packages/ui/tests/forms-basic.test.tsx` — Consolidated unit test suite covering `FormField` ARIA associations, `Input`, `Textarea`, `Checkbox`/`CheckboxGroup`, `RadioGroup`/`RadioItem`, and `Switch`.
- `packages/ui/tests/forms-select.test.tsx` — Consolidated unit test suite covering `Select`, `Combobox`, and `MultiSelect` keyboard navigation, typeahead/search filtering, multi-selection, pill removal, and `FormField` integration.
- `packages/ui/tests/forms-advanced.test.tsx` — Consolidated unit test suite covering `Slider`, `RangeSlider`, `NumberInput` clamping/precision, and `useForm` validation workflows.
- `packages/ui/tests/primitives.test.tsx` — Unit test suite covering `Box`, `Stack`, `Grid`, `GridItem`, `Container`, `Portal`, and `VisuallyHidden` primitives.
- `packages/ui/tests/display.test.tsx` — Unit test suite covering `Typography` (`Heading`, `Text`, `Code`), `Button`, `IconButton`, `ButtonGroup`, `Badge`, `Tag`, `Avatar`, `Card`, `Skeleton`, and `ProgressBar`.
- `packages/ui/tests/modal.test.tsx` — Unit test suite covering `Modal`, `ModalHeader`, `ModalBody`, `ModalFooter`, `Portal` mounting, `useLockBodyScroll` reference counting, `useFocusTrap` focus cycling/restoration, and Escape/backdrop/close-button dismissal.
- `packages/ui/tests/drawer.test.tsx` — Unit test suite covering `Drawer` / `SlideOver` `left`/`right`/`top`/`bottom` placements, `Portal` mounting, `useLockBodyScroll`, `useFocusTrap` focus cycling/restoration, nested Escape stacking, and backdrop dismissal.
- `packages/ui/tests/popover.test.tsx` — Unit test suite covering `Popover` trigger ARIA states, anchor positioning, viewport boundary flipping and shifting, click-outside/Escape/close-button dismissal, directional arrow placement, and focus management.
- `packages/ui/tests/tooltip.test.tsx` — Unit test suite covering `Tooltip` hover/focus open and close delays, `aria-describedby` linkage and ID merging, placements, viewport flipping, directional arrows, interactive hover, and `Escape` dismissal.
- `packages/ui/tests/dropdownMenu.test.tsx` — Unit test suite covering `DropdownMenu`, `MenuTrigger`, `MenuList`, `MenuItem`, and `MenuSeparator` WAI-ARIA attributes, keyboard opening (`ArrowDown`/`ArrowUp`/`Enter`/`Space`), roving navigation, typeahead, checkable roles, and dismissal.
- `packages/ui/tests/alert.test.tsx` — Unit test suite covering `Alert` banner and `Callout` inline components across `info`/`success`/`warning`/`error` statuses, variants, ARIA linking, action slots, and controlled/uncontrolled dismissal.
- `packages/ui/tests/toast.test.tsx` — Unit test suite covering `ToastProvider`, `useToast`, and `ToastViewport` FIFO queue promotion, auto-dismiss timers with hover pause/resume, manual/action dismissal, updates, and `Portal` viewport placement.
- `packages/ui/tests/tabs.test.tsx` — Unit test suite covering `Tabs`, `TabList`, `Tab`, `TabPanels`, and `TabPanel` WAI-ARIA associations, horizontal/vertical orientations, automatic/manual activation, disabled tab skipping, controlled selection, `keepMounted`/`lazyMount`, and nested Tabs isolation.
- `packages/ui/tests/accordion.test.tsx` — Unit test suite covering `Accordion` single/multiple modes, `collapsible` opt-out, WAI-ARIA trigger navigation, disabled item skipping, `keepMounted`, and nested accordion isolation.
- `packages/ui/tests/navigation.test.tsx` — Unit test suite covering `Breadcrumbs`, `Pagination`, and `paginationUtils` semantic landmarks, ellipsis collapsing/windows, page-size selectors, and controlled/uncontrolled state.
- `packages/ui/tests/overlays.test.tsx` — Consolidated unit test suite covering `Modal`, `Drawer`/`SlideOver`, `Popover`, `Tooltip`, and `DropdownMenu` accessibility, focus restoration, and dismissal.
- `packages/ui/tests/nav-feedback.test.tsx` — Consolidated unit test suite covering `Alert`/`Callout`, `Toast` queue lifecycle, `Tabs` keyboard navigation, `Accordion`, `Breadcrumbs`, and `Pagination`.
- `packages/ui/tests/datatable.test.tsx` — Unit test suite covering `DataTable` typed columns, sorting, filtering, selection/bulk actions, column resizing, pagination, and loading/empty states.
- `packages/ui/tests/commandPalette.test.tsx` — Unit test suite covering `CommandPalette` global shortcuts (`Cmd+K`/`Ctrl+K`), fuzzy search scoring, grouped navigation, and dismissal.
- `packages/ui/tests/datepicker.test.tsx` & `packages/ui/tests/dateRangePicker.test.tsx` — Unit test suites covering `DatePicker` and `DateRangePicker` calendar grids, month navigation, keyboard arrow movement, range selection, constraints, and formatting.
- `packages/ui/tests/fileDropzone.test.tsx` — Unit test suite covering `FileDropzone` drag-and-drop, file input fallback, MIME/size/count validation, `FormField` integration, and preview list management.
- `packages/ui/tests/stepper.test.tsx` — Unit test suite covering `Stepper` / `Wizard` declarative and compound rendering, status resolution, clickable/linear step navigation, keyboard navigation, and horizontal/vertical wizard panels.
- `packages/ui/tests/widgets.test.tsx` — Consolidated unit test suite covering `CommandPalette` shortcut/filtering, `FileDropzone` MIME/size validation, and `Stepper` state transitions.

## Package Publishing Surface (`insrcl`)

`packages/ui/package.json` is configured for dual ESM/CJS distribution and TypeScript declarations:

- `main`: `./dist/index.cjs`
- `module`: `./dist/index.js`
- `types`: `./dist/index.d.ts`
- `exports`:
  - `.`: `{ types: "./dist/index.d.ts", import: "./dist/index.js", require: "./dist/index.cjs" }`
  - `./styles.css`: `./dist/styles.css`
  - `./package.json`: `./package.json`
- `peerDependencies`: `react` (`^18.0.0 || ^19.0.0`), `react-dom` (`^18.0.0 || ^19.0.0`)
- `sideEffects`: `["**/*.css"]`
- `files`: `["dist", "README.md"]`

## Scripts

```bash
npm run dev                             # Start the root preview app on port 3000
npm run lint                            # Run ESLint across the monorepo
npm run typecheck                       # Typecheck root and all workspace packages
npm run format                          # Format codebase with Prettier
npm run format:check                    # Verify Prettier formatting
npm run build:ui                        # Build insrcl ESM, CJS, styles.css, and .d.ts outputs
npm run build:types --workspace=insrcl  # Emit packages/ui/dist/*.d.ts declarations
npm test                                # Run Vitest + React Testing Library tests
npm run build                           # Build the root Vite application
```
