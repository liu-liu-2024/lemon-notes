import React, { useEffect } from 'react';
import { Rnd } from 'react-rnd';
import { useAIConversation } from '../hooks/useAIConversation';
import AIConversationCore from './AIConversationCore';
import './AIDetachedDialog.css';

function AIDetachedDialog({
  isOpen,
  onClose,
  initialMessages,
  initialModel,
  initialReferenceImages,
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
}) {
  const conversation = useAIConversation({
    noteContent,
    currentNoteId,
    attachments,
    isVisible: isOpen,
    initialMessages,
    initialModel,
    initialReferenceImages,
  });

  // 当弹窗打开时，同步最新的初始消息和参考图
  useEffect(() => {
    if (isOpen) {
      if (initialMessages) {
        conversation.setMessages(initialMessages);
      }
      if (initialReferenceImages && Array.isArray(initialReferenceImages)) {
        conversation.setReferenceImages(initialReferenceImages);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialMessages, initialReferenceImages]);

  // ESC 键关闭
  useEffect(() => {
    const handleEscKey = (event) => {
      if (event.key === 'Escape' && isOpen) {
        handleClose();
      }
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscKey);
      return () => document.removeEventListener('keydown', handleEscKey);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleClose = () => {
    if (onClose) {
      onClose(conversation.messages, conversation.referenceImages);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="ai-detached-overlay">
      <Rnd
        default={{
          x: window.innerWidth * 0.05,
          y: window.innerHeight * 0.075,
          width: Math.min(1400, window.innerWidth * 0.9),
          height: window.innerHeight * 0.85,
        }}
        minWidth={600}
        minHeight={400}
        bounds="parent"
        dragHandleClassName="ai-core-header"
        className="ai-detached-rnd"
        enableResizing={{
          top: false,
          right: true,
          bottom: true,
          left: true,
          topRight: false,
          bottomRight: true,
          bottomLeft: true,
          topLeft: false,
        }}
      >
        <div
          className="ai-detached-dialog"
          onClick={(e) => e.stopPropagation()}
        >
          <AIConversationCore
            {...conversation}
            headerTitle="AI 对话"
            headerTitleHint="— 独立窗口 (ESC 关闭)"
            noteContent={noteContent}
            currentNoteId={currentNoteId}
            attachments={attachments}
            showDetachButton={false}
            onClose={handleClose}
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
      </Rnd>
    </div>
  );
}

export default AIDetachedDialog;
