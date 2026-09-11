import React from 'react';
import { useAIConversation } from '../hooks/useAIConversation';
import AIConversationCore from './AIConversationCore';
import './AIPanel.css';

function AIPanel({
  isVisible,
  selectedText,
  requestId,
  modelsVersion,
  noteContent,
  onInsert,
  onSaveAsAttachment,
  currentNoteId,
  attachments,
  onAddAttachment,
  onDeleteAttachment,
  onPreviewAttachment,
  onDownloadAttachment,
  onRenameAttachment,
  onInsertAttachment,
  style,
}) {
  const conversation = useAIConversation({
    noteContent,
    currentNoteId,
    modelsVersion,
    selectedText,
    requestId,
    isVisible,
    attachments,
  });

  if (!isVisible) return null;

  return (
    <div className="ai-panel" style={style}>
      <AIConversationCore
        {...conversation}
        noteContent={noteContent}
        currentNoteId={currentNoteId}
        attachments={attachments}
        onInsert={onInsert}
        onSaveAsAttachment={onSaveAsAttachment}
        onAddAttachment={onAddAttachment}
        onDeleteAttachment={onDeleteAttachment}
        onPreviewAttachment={onPreviewAttachment}
        onDownloadAttachment={onDownloadAttachment}
        onRenameAttachment={onRenameAttachment}
        onInsertAttachment={onInsertAttachment}
      />
    </div>
  );
}

export default AIPanel;
