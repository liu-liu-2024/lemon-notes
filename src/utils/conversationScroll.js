export function scrollConversationToEnd(endMarker) {
  const messages = endMarker?.parentElement;
  if (messages) messages.scrollTop = messages.scrollHeight;
}
