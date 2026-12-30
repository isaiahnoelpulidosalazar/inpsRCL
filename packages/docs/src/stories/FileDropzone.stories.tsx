import { useState } from 'react';
import {
  Box,
  Code,
  FileDropzone,
  FormField,
  Stack,
  Text,
  ThemeProvider,
  formatFileSize,
} from 'inpsrcl';
import type { Meta, StoryObj } from './storyTypes';

const meta: Meta<typeof FileDropzone> = {
  title: 'Components/FileDropzone',
  component: FileDropzone,
  tags: ['autodocs'],
  decorators: [
    (Story, context) => (
      <ThemeProvider applyToRoot={false}>
        <Box p="4" bg="bg" color="text" maxW={600}>
          {Story(context.args, context)}
        </Box>
      </ThemeProvider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Drag-and-drop FileDropzone with native input fallback, MIME/extension filtering, size and maxFiles limits, custom validators, rejection alerts, and removable previews.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

function MultiFileUploaderDemo() {
  const [files, setFiles] = useState<File[]>([]);

  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);

  return (
    <Stack gap="3">
      <FileDropzone
        files={files}
        onFilesChange={setFiles}
        accept="image/*,.pdf"
        maxSize={5 * 1024 * 1024}
        maxFiles={4}
        title="Drop release assets or browse files"
        description="Accepted formats: PNG, JPG, SVG, WebP, or PDF up to 5 MB each."
      />
      <Text size="sm" muted>
        Attached: <Code>{files.length}</Code> files (<Code>{formatFileSize(totalBytes)}</Code>)
      </Text>
    </Stack>
  );
}

export const MultiFileUploader: Story = {
  render: () => <MultiFileUploaderDemo />,
};

export const CustomValidatorSingleFile: Story = {
  render: () => (
    <FileDropzone
      multiple={false}
      accept=".json,.ts,.tsx"
      size="lg"
      validator={(file) =>
        file.name.includes(' ') ? 'Filenames must not contain whitespace characters.' : null
      }
      title="Upload single schema or TypeScript source"
      description="Custom validator rejects filenames containing spaces."
    />
  ),
};

export const FormFieldAndStates: Story = {
  render: () => (
    <Stack gap="4">
      <FormField
        label="Signed Checksum Manifest"
        error="At least one checksum file is required before release."
        required
      >
        <FileDropzone accept=".txt,.sha256" multiple={false} size="sm" />
      </FormField>
      <FileDropzone
        disabled
        size="sm"
        title="Uploads locked"
        description="Disabled dropzone state inherits ARIA disabled semantics."
      />
    </Stack>
  ),
};
