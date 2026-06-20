import { Header } from "./components/Header";

const ACCOUNT_API_KEYS_URL = "https://www.reactor.inc/account/api-keys";

export function SetupRequired() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f3eee3] text-[#251c18]">
      <Header />
      <main className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-md rounded border border-[#d2c5af] bg-[#fffaf0] p-6">
          <h2 className="text-base font-semibold">Setup required</h2>
          <p className="mt-1 text-sm text-[#6c5941]">
            This app needs a Reactor API key to mint session tokens. You only
            need to do this once.
          </p>

          <ol className="mt-5 space-y-4 text-sm text-[#473626]">
            <li className="flex gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#c9b99d] text-[11px] text-[#8c6d47]">
                1
              </span>
              <span>
                Create an API key at{" "}
                <a
                  href={ACCOUNT_API_KEYS_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#9f2f26] underline-offset-2 hover:underline"
                >
                  reactor.inc/dashboard
                </a>
                . It starts with <code>rk_</code>.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#c9b99d] text-[11px] text-[#8c6d47]">
                2
              </span>
              <div className="min-w-0 flex-1">
                <p>
                  Save it to <code>.env.local</code> in the project root:
                </p>
                <pre className="mt-2 overflow-x-auto rounded border border-[#d2c5af] bg-white p-2 font-mono text-xs text-[#473626]">
                  REACTOR_API_KEY=rk_your_key_here
                </pre>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#c9b99d] text-[11px] text-[#8c6d47]">
                3
              </span>
              <span>
                Restart the dev server (<code>pnpm dev</code>) so the new
                variable is picked up.
              </span>
            </li>
          </ol>

          <p className="mt-6 border-t border-[#d2c5af] pt-4 text-[11px] text-[#8c6d47]">
            The key is read only on the server. The browser only sees
            short-lived JWTs minted from it.
          </p>
        </div>
      </main>
    </div>
  );
}
