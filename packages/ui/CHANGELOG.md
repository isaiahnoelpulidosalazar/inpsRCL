# insrcl

## 1.0.0

### Major Changes

- Initial v1.0.0 stable release of `insrcl`, a zero-runtime-dependency React + TypeScript component library featuring:
  - Design tokens (`colors`, `spacing`, `radii`, `shadows`, `zIndices`, `typography`), `ThemeProvider` (`light`/`dark`/`system`), and `--insrcl-*` CSS custom property injection.
  - Core utilities (`cn`, `mergeRefs`, `assignRef`) and accessibility/interaction hooks (`useControllableState`, `useClickOutside`, `useEscapeKey`, `useFocusTrap`, `useDebounce`, `useThrottle`, `useMediaQuery`, `useBreakpoint`, `useClipboard`, `useKeyboardShortcut`, `useLockBodyScroll`, `useVirtualList`, `useForm`).
  - Layout primitives (`Box`, `Stack`, `Grid`, `GridItem`, `Container`, `Portal`, `VisuallyHidden`).
  - Display, form, overlay, feedback, navigation, and advanced data/workflow components (`Heading`, `Text`, `Code`, `Button`, `IconButton`, `ButtonGroup`, `Badge`, `Tag`, `StatusDot`, `Avatar`, `Card`, `Skeleton`, `ProgressBar`, `FormField`, `Input`, `Textarea`, `Checkbox`, `CheckboxGroup`, `RadioGroup`, `RadioItem`, `Switch`, `Select`, `Combobox`, `MultiSelect`, `Slider`, `RangeSlider`, `NumberInput`, `Modal`, `Drawer`/`SlideOver`, `Popover`, `Tooltip`, `DropdownMenu`, `Alert`, `Callout`, `ToastProvider`/`useToast`, `Tabs`, `Accordion`, `Breadcrumbs`, `Pagination`, `DataTable`, `CommandPalette`, `DatePicker`, `DateRangePicker`, `FileDropzone`, `Stepper`/`Wizard`).
  - Tree-shakeable ESM/CJS builds, single `insrcl/styles.css` stylesheet, strict `.d.ts` declarations, Storybook CSF3 stories, Changesets SemVer automation, and GitHub Actions CI + npm provenance release workflows.
