import { expect, it } from 'vitest';
import { scrollConversationToEnd } from './conversationScroll';

it('scrolls only the message list instead of its outer workspace', () => {
  const workspace = document.createElement('div');
  const messages = document.createElement('div');
  const endMarker = document.createElement('div');
  workspace.append(messages);
  messages.append(endMarker);
  Object.defineProperty(messages, 'scrollHeight', { value: 640 });

  scrollConversationToEnd(endMarker);

  expect(messages.scrollTop).toBe(640);
  expect(workspace.scrollTop).toBe(0);
});
