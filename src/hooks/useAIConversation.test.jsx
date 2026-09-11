import React, { useEffect } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAIConversation } from './useAIConversation';
import {
  aiConversationService,
  aiModelService,
  apiKeyService,
} from '../services/dataService';

vi.mock('../services/dataService', () => ({
  aiModelService: {
    getAll: vi.fn(),
  },
  apiKeyService: {
    getByProvider: vi.fn(),
  },
  aiConversationService: {
    load: vi.fn(),
    save: vi.fn(),
  },
}));

function ConversationHarness({ attachments }) {
  const conversation = useAIConversation({
    noteContent: '',
    currentNoteId: 99,
    isVisible: true,
    attachments,
  });

  useEffect(() => {
    if (conversation.models.length > 0) {
      conversation.handleAttachmentToggle(attachments[0]);
      conversation.setInputText('Summarize the attachment');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation.models.length]);

  return (
    <button
      onClick={conversation.handleSend}
      disabled={
        !conversation.selectedModel ||
        !conversation.inputText ||
        conversation.selectedAttachments.length === 0
      }
    >
      Send
    </button>
  );
}

describe('useAIConversation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    aiConversationService.load.mockResolvedValue({ messages: [] });
    aiModelService.getAll.mockResolvedValue([
      {
        id: 1,
        provider: 'openai',
        model_identifier: 'test-model',
        model_type: 'text',
        is_enabled: true,
        is_default: true,
        max_tokens: 1024,
      },
    ]);
    apiKeyService.getByProvider.mockResolvedValue('test-key');
    window.electronAPI = {
      attachment: {
        readFile: vi.fn().mockResolvedValue({
          success: true,
          content: 'raw attachment body that should not be saved',
        }),
      },
      ai: {
        generateText: vi.fn().mockResolvedValue({
          success: true,
          content: 'Done',
        }),
      },
    };
  });

  it('saves only numbered attachment references in conversation history', async () => {
    render(
      <ConversationHarness
        attachments={[
          {
            id: 5,
            note_id: 99,
            file_name: 'paper.txt',
            file_path: 'D:/paper.txt',
            file_type: 'text/plain',
          },
        ]}
      />
    );

    const sendButton = screen.getByRole('button', { name: 'Send' });
    await waitFor(() => {
      expect(sendButton).toBeEnabled();
    });

    await act(async () => {
      fireEvent.click(sendButton);
    });

    await waitFor(() => {
      expect(aiConversationService.save).toHaveBeenCalled();
    });
    const savedMessages = aiConversationService.save.mock.calls[0][1].messages;
    expect(JSON.stringify(savedMessages)).toContain('[1] paper.txt');
    expect(JSON.stringify(savedMessages)).not.toContain('raw attachment body that should not be saved');
  });
});
