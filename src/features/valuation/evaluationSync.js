const CHANNEL_NAME = 'dvs-examiner-script-updates';
const STORAGE_KEY = 'dvs_examiner_script_update_signal';

export function broadcastEvaluationUpdated(payload) {
  const message = { ...payload, timestamp: Date.now() };
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(CHANNEL_NAME);
      channel.postMessage(message);
      channel.close();
    }
  } catch {
    // Ignore when BroadcastChannel is unavailable
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(message));
  } catch {
    // Ignore storage access errors
  }
}

export function subscribeEvaluationUpdates(onUpdate) {
  let channel = null;

  const handleChannelMessage = (event) => {
    onUpdate(event.data);
  };

  const handleStorage = (event) => {
    if (event.key === STORAGE_KEY && event.newValue) {
      try {
        onUpdate(JSON.parse(event.newValue));
      } catch {
        // Ignore malformed payloads
      }
    }
  };

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.addEventListener('message', handleChannelMessage);
    }
  } catch {
    channel = null;
  }

  window.addEventListener('storage', handleStorage);

  return () => {
    if (channel) {
      channel.removeEventListener('message', handleChannelMessage);
      channel.close();
    }
    window.removeEventListener('storage', handleStorage);
  };
}
