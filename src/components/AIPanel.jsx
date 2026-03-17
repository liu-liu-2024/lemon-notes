import React, { useState } from 'react';
import { useAIConversation } from '../hooks/useAIConversation';
import AIConversationCore from './AIConversationCore';
import AIDetachedDialog from './AIDetachedDialog';
import './AIPanel.css';

function AIPanel({
  isVisible,
  onClose,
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
  const [showDetachedDialog, setShowDetachedDialog] = useState(false);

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

  const handleDetachedClose = (updatedMessages, updatedReferenceImages) => {
    if (updatedMessages && Array.isArray(updatedMessages)) {
      conversation.setMessages(updatedMessages);
    }
    if (updatedReferenceImages && Array.isArray(updatedReferenceImages)) {
      conversation.setReferenceImages(updatedReferenceImages);
    }
    setShowDetachedDialog(false);
  };

  return (
    <>
      <div className="ai-panel" style={style}>
        <AIConversationCore
          {...conversation}
          headerTitle="AI 对话"
          noteContent={noteContent}
          currentNoteId={currentNoteId}
          attachments={attachments}
          showDetachButton={true}
          onDetach={() => setShowDetachedDialog(true)}
          onClose={onClose}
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

      <AIDetachedDialog
        isOpen={showDetachedDialog}
        onClose={handleDetachedClose}
        initialMessages={conversation.messages}
        initialModel={conversation.selectedModel}
        initialReferenceImages={conversation.referenceImages}
        noteContent={noteContent}
        onInsert={onInsert}
        onSaveAsAttachment={onSaveAsAttachment}
        currentNoteId={currentNoteId}
        attachments={attachments}
        onAddAttachment={onAddAttachment}
        onDeleteAttachment={onDeleteAttachment}
        onPreviewAttachment={onPreviewAttachment}
        onDownloadAttachment={onDownloadAttachment}
        onRenameAttachment={onRenameAttachment}
        onInsertAttachment={onInsertAttachment}
      />
    </>
  );
}

export default AIPanel;
