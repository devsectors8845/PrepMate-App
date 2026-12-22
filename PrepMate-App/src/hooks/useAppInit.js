import { useCallback, useEffect, useState } from "react";
import * as services from "../services";

const timeout = (p, ms = 8000) =>
  Promise.race([
    p,
    new Promise((_, no) => setTimeout(() => no(new Error("timeout")), ms)),
  ]);

export default function useAppInit() {
  const [state, setState] = useState({ route: null, problem: null });
  const [slow, setSlow] = useState(false);

  const start = useCallback(async () => {
    setState({ route: null, problem: null });
    setSlow(false);
    const timer = setTimeout(() => setSlow(true), 800);
    const go = (route) => setState({ route, problem: null });
    const fail = (problem) => setState({ route: null, problem });

    try {
      await timeout(services.loadTheme());
      const config = await timeout(services.loadConfig());
      if (config.updateRequired) return fail("update");
      if (config.maintenance) return fail("maintenance");

      const token = await timeout(services.getToken()); // secure storage
      if (!token) {
        return go((await services.hasLoggedInBefore()) ? "Login" : "Welcome");
      }
      const user = await timeout(services.refreshSession(token));
      go(user.profileComplete ? "Home" : "CompleteProfile");
    } catch (e) {
      if (e.status === 401)
        go("Login"); // session expired
      else fail("network"); // offline, timeout or server error
    } finally {
      clearTimeout(timer);
      setSlow(true); // show the loader again only if a message isn't shown
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => { void start(); }, 0);
    return () => clearTimeout(timer);
  }, [start]);
  return { ...state, slow, retry: start };
}
