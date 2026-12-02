import { useEffect, useState } from "react";

import "./App.css";
import type { IStreamContext } from "@/types";

function App() {
  const [streamContext, setStreamContext] = useState<IStreamContext | null>(
    null,
  );

  useEffect(() => {
    const fetchContext = async () => {
      try {
        const stream: IStreamContext | null = await browser.runtime.sendMessage(
          {
            type: "GET_STREAM_CONTEXT",
          },
        );

        setStreamContext(stream);
      } catch (error) {
        console.log(error);
        setStreamContext(null);
      }
    };

    void fetchContext();
  }, []);

  return <div>Hello</div>;
}

export default App;
