import type { Plugin, PluginModule } from "@opencode-ai/plugin"
import { tool } from "@opencode-ai/plugin"

const MAX_TITLE_LENGTH = 200

function cleanTitle(input: string) {
  const title = input.trim().replace(/\s+/g, " ")
  if (!title) return ""
  if (title.length <= MAX_TITLE_LENGTH) return title
  return title.slice(0, MAX_TITLE_LENGTH)
}

const server: Plugin = async ({ client }) => ({
  tool: {
    session_current: tool({
      description: "Get the current OpenCode session id and title.",
      args: {},
      async execute(_args, context) {
        const session = await client.session.get({ path: { id: context.sessionID } })
        const title = session.data?.title ?? ""
        return {
          output: JSON.stringify({ id: context.sessionID, title }, null, 2),
          metadata: { sessionID: context.sessionID, title },
        }
      },
    }),

    session_rename: tool({
      description: "Rename a session title. Defaults to current session when session_id is omitted.",
      args: {
        title: tool.schema.string().describe("New session title"),
        session_id: tool.schema.string().optional().describe("Optional ses_* session id"),
      },
      async execute(args, context) {
        const targetSessionID = args.session_id?.trim() || context.sessionID
        const nextTitle = cleanTitle(args.title)
        if (!nextTitle) {
          return {
            output: "Title cannot be empty.",
            metadata: { sessionID: targetSessionID, updated: false },
          }
        }

        await client.session.update({
          path: { id: targetSessionID },
          body: { title: nextTitle },
        })

        return {
          output: JSON.stringify({ id: targetSessionID, title: nextTitle, updated: true }, null, 2),
          metadata: { sessionID: targetSessionID, title: nextTitle, updated: true },
        }
      },
    }),
  },
})

const plugin: PluginModule = {
  id: "opencode-session-tools",
  server,
}

export default plugin
