import { useEffect, useState } from "react";
import type { IStreamContext } from "@/types";
import "./App.css";

function App() {
  const [streamContext, setStreamContext] = useState<IStreamContext | null>(
    null,
  );

  // Pull mechanism
  useEffect(() => {
    const fetchContext = async () => {
      try {
        const context: IStreamContext | null =
          await browser.runtime.sendMessage({
            type: "GET_STREAM_CONTEXT",
          });

        setStreamContext(context);
      } catch (error) {
        console.error(error);
        setStreamContext(null);
      }
    };

    void fetchContext();
  }, []);

  // Push mechanism
  useEffect(() => {
    const handleMsg = (message: {
      type: string;
      payload: IStreamContext | null;
    }) => {
      if (message.type === "STREAM_CONTEXT_UPDATED") {
        setStreamContext(message.payload);
      }
    };

    browser.runtime.onMessage.addListener(handleMsg);

    return () => {
      browser.runtime.onMessage.removeListener(handleMsg);
    };
  }, []);

  return (
    <main>
      <h1>Phix</h1>
      <p>Predict the next moment.</p>

      {streamContext ? (
        <div>
          <p>Platform: {streamContext.platform}</p>
          <p>Identifier: {streamContext.identifier}</p>
          <p>URL: {streamContext.url}</p>
        </div>
      ) : (
        <p>No stream detected</p>
      )}
    </main>
  );
}

export default App;
