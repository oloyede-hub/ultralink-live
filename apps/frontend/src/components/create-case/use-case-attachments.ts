'use client';

import { useEffect, useRef, useState } from 'react';

export const attachmentAccept = '.jpg,.jpeg,.png,.pdf,.dcm,.dicom,.docx,application/dicom';
const maxFileSize = 50 * 1024 * 1024;

export interface CaseAttachment {
  id: string;
  file: File;
  url: string;
  kind: 'image' | 'pdf' | 'document';
}

export function useCaseAttachments() {
  const registry = useRef(new Map<string, CaseAttachment>());
  const [attachments, setAttachments] = useState<CaseAttachment[]>([]);
  const [fileErrors, setFileErrors] = useState<string[]>([]);

  useEffect(() => {
    const files = registry.current;
    return () => {
      files.forEach((attachment) => URL.revokeObjectURL(attachment.url));
      files.clear();
    };
  }, []);

  function addFiles(files: File[]) {
    const errors: string[] = [];

    for (const file of files) {
      if (registry.current.size >= 10) {
        errors.push('You can attach up to 10 files per case.');
        break;
      }
      const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
      if (
        !['jpg', 'jpeg', 'png', 'pdf', 'dcm', 'dicom', 'docx'].includes(extension) &&
        file.type !== 'application/dicom'
      ) {
        errors.push(`${file.name}: use JPG, PNG, PDF, DICOM or DOCX.`);
        continue;
      }
      if (file.size === 0 || file.size > maxFileSize) {
        errors.push(
          `${file.name}: ${file.size === 0 ? 'this file is empty.' : 'exceeds the 50 MB limit.'}`,
        );
        continue;
      }

      const id = JSON.stringify([file.name, file.size, file.lastModified]);
      if (registry.current.has(id)) {
        errors.push(`${file.name}: already attached.`);
        continue;
      }

      try {
        registry.current.set(id, {
          id,
          file,
          url: URL.createObjectURL(file),
          kind: ['jpg', 'jpeg', 'png'].includes(extension)
            ? 'image'
            : extension === 'pdf'
              ? 'pdf'
              : 'document',
        });
      } catch {
        errors.push(`${file.name}: could not be added. Please try again.`);
      }
    }

    setAttachments(Array.from(registry.current.values()));
    setFileErrors(errors);
  }

  function removeFile(id: string) {
    const attachment = registry.current.get(id);
    if (!attachment) return;
    URL.revokeObjectURL(attachment.url);
    registry.current.delete(id);
    setAttachments(Array.from(registry.current.values()));
    setFileErrors([]);
  }

  return { attachments, fileErrors, addFiles, removeFile };
}
