type Trouble = { title: string; help: string; fix: "settings" | "retry" };

/** Turns an error code into plain words. Unknown codes keep the original message. */
export function explainTrouble(code: string, message: string): Trouble {
  switch (code) {
    case "no_token":
      return { title: "Connect your AI", help: "Shuka runs on the AI plan you already have, through hari-runner on this computer.", fix: "settings" };
    case "unreachable":
      return { title: "Your AI isn't running", help: "Turn hari-runner on in Settings, then try again.", fix: "settings" };
    case "no_starter":
      return { title: "Shuka can't turn it on yet", help: "Run the setup command from Shuka's settings once more. It gives Shuka a small starter that can only start hari-runner.", fix: "settings" };
    case "declined":
      return { title: "The browser said no", help: "Shuka needs that permission to turn hari-runner on. You can also run this in a terminal: hari-runner start --background", fix: "settings" };
    case "forbidden":
      return { title: "hari-runner doesn't know Shuka yet", help: "Let Shuka's address in, then restart hari-runner. Settings shows how.", fix: "settings" };
    case "unauthorized":
      return { title: "The token doesn't match", help: "Paste the current token from hari-runner in Settings.", fix: "settings" };
    case "limit_reached":
      return { title: "Your AI plan has reached its limit", help: message, fix: "retry" };
    case "login_required":
    case "not_installed":
    case "model_unavailable":
      return { title: "Your AI tool needs attention", help: message, fix: "settings" };
    case "timeout":
      return { title: "That took too long", help: "Try again, or try with less text.", fix: "retry" };
    case "refused":
      return { title: "The AI declined this one", help: message, fix: "retry" };
    default:
      return { title: "That didn't work", help: message, fix: "retry" };
  }
}
