import {AiConnect, McpToolSource} from '@tensorpass/aiconnect';
import {AiChatPanel, AiConnectProvider} from '@tensorpass/aiconnect-react';
import '@tensorpass/aiconnect-react/styles.css';

const client = new AiConnect({
  siteKey: import.meta.env.VITE_TENSORPASS_SITE_KEY,
});
const tools = new McpToolSource('/api/mcp', 'Your shop');

export const App = () => (
  <AiConnectProvider client={client}>
    <AiChatPanel
      system="Search this shop's catalog before you recommend anything."
      tools={tools}
      approval="ask"
    />
  </AiConnectProvider>
);
