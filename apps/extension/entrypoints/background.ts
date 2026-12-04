import { createChatBufferService } from "../services/chat-buffer.service";
import { registerMessageListeners } from "../services/message.service";
import { registerTabListeners } from "../services/tab.service";
import { CHAT_FLUSH_INTERVAL } from "../types";

export default defineBackground(() => {
  const {
    flushAll,
    getExistingBuffer,
    releaseBuffer,
    flushPendingChat,
    getBuffer,
    flushBuffer,
  } = createChatBufferService();

  setInterval(flushAll, CHAT_FLUSH_INTERVAL);

  registerTabListeners({ getExistingBuffer, releaseBuffer });

  browser.sidePanel
    .setPanelBehavior({
      openPanelOnActionClick: true,
    })
    .catch(console.error);

  registerMessageListeners({ flushBuffer, flushPendingChat, getBuffer });
});
