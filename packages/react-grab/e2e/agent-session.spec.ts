import { execFile, execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import type { Page } from "@playwright/test";
import { AGENT_DIRECTORY_URL, AGENT_GRAB_DEFAULT_PROMPT } from "../src/constants.js";
import { CLIPBOARD_ICON_PATHS, ROBOT_2_ICON_PATHS } from "../src/material-icon-paths.js";
import { expect, test } from "./fixtures.js";

interface Delivery {
  id: string;
  sessionId: string;
  worktree: string;
  content: string;
  imagePath: string;
  prompt: string;
}
const listener = fileURLToPath(new URL("../bin/listen.js", import.meta.url));
const startListener = (name: string, origin: string, cwd: string) => {
  const child = spawn(
    process.execPath,
    [listener, "--stream", "--name", name, "--origin", origin],
    {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  const records: Delivery[] = [];
  createInterface({ input: child.stdout }).on("line", (line) => records.push(JSON.parse(line)));
  let reader = "";
  let preview = "";
  createInterface({ input: child.stderr }).on("line", (line) => {
    if (line.startsWith("Wait for a grab: ")) reader = line.split(" ").at(-1) ?? "";
    if (line.startsWith("Preview link: ")) preview = line.slice("Preview link: ".length);
  });
  const next = async (after?: string) => {
    const args = [listener, "--next", reader];
    if (after) args.push("--after", after);
    const result = await promisify(execFile)(process.execPath, args, { timeout: 10_000 });
    return JSON.parse(result.stdout);
  };
  return { child, records, name, next, preview: () => preview };
};
const grab = async (page: Page) => {
  await page.waitForFunction(() => Boolean(window.__REACT_GRAB__));
  await page.evaluate(() => window.__REACT_GRAB__?.activate());
  const element = page.locator("[data-testid='todo-list'] li:first-child span").first();
  await element.scrollIntoViewIfNeeded();
  const bounds = await element.boundingBox();
  if (!bounds) throw new Error("Missing grab target");
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  await page.mouse.move(x, y);
  await expect
    .poll(() => page.evaluate(() => window.__REACT_GRAB__?.getState().targetElement?.textContent))
    .toBe("Buy groceries");
  await page.mouse.click(x, y);
  await expect(page.getByPlaceholder(/Optional context|Message agent/)).toBeVisible();
};
const send = async (page: Page, prompt: string) => {
  const input = page.getByPlaceholder("Message agent");
  await input.fill(prompt);
  await input.press("Enter");
};

test("the grab destination shows provider icons and holds its layout when switching", async ({
  page,
}) => {
  const providers = [
    { label: "OpenAI Codex", icon: "codex" },
    { label: "Claude Code", icon: "claude" },
    { label: "Cursor", icon: "cursor" },
    { label: "GitHub Copilot", icon: "copilot" },
    { label: "Gemini CLI", icon: "gemini" },
    { label: "Rovo Dev", icon: "rovo-dev" },
    { label: "A much longer name for a custom coding agent", icon: "robot" },
  ];
  const port = 49827;
  const corsHeaders = { "access-control-allow-origin": "*" };
  await page.route(AGENT_DIRECTORY_URL, (route) =>
    route.fulfill({
      headers: corsHeaders,
      json: providers.map(({ label }, index) => ({
        id: `496c0cd3-2801-4804-a90a-00000000000${index}`,
        label,
        worktree: "test-worktree",
        port,
      })),
    }),
  );
  await page.route(`http://127.0.0.1:${port}/*`, (route) =>
    route.fulfill({ status: 204, headers: corsHeaders }),
  );

  await page.goto("/");
  await grab(page);
  const pill = page.locator("[data-react-grab-completion]");
  const trigger = pill.getByRole("button", { name: /^Grab destination:/ });
  const menu = page.getByRole("menu", { name: "Grab destination" });
  const clipboard = menu.getByRole("menuitemradio", { name: "Copy to clipboard" });
  const prompt = pill.getByRole("textbox");
  const icon = "[data-react-grab-destination-icon]";
  const geometry = () =>
    Promise.all([
      pill.boundingBox(),
      trigger.boundingBox(),
      prompt.boundingBox(),
      pill.getByRole("button", { name: "Copy image" }).boundingBox(),
      pill.getByRole("button", { name: "Dismiss" }).boundingBox(),
    ]);

  await expect(trigger).toHaveAccessibleName("Grab destination: Clipboard");
  await expect(trigger).toHaveText("");
  await expect(pill.locator(":scope > div > svg")).toHaveCount(0);
  await expect(prompt).toBeDisabled();
  await expect(prompt).not.toBeFocused();
  await expect(pill.locator(".completion-copied-label")).toHaveText("Copied prompt");
  await expect(prompt).toBeEnabled();
  await expect(trigger.locator(".completion-checkmark")).toHaveCount(0);
  await expect(trigger.locator(".completion-destination-icon")).toHaveCSS("opacity", "1");
  await expect(pill.locator(".completion-copied-label")).toHaveCount(0);
  await expect(prompt).toHaveAttribute("placeholder", "Optional context");
  await expect(trigger.locator(icon)).toHaveAttribute(
    "data-react-grab-destination-icon",
    "clipboard",
  );
  await expect(trigger.locator(icon).locator("path")).toHaveAttribute(
    "d",
    CLIPBOARD_ICON_PATHS.filled,
  );
  const initialGeometry = await geometry();
  for (const provider of providers) {
    await trigger.click();
    await expect(clipboard.locator(icon)).toHaveAttribute(
      "data-react-grab-destination-icon",
      "clipboard",
    );
    const row = menu.getByRole("menuitemradio", { name: new RegExp(provider.label) });
    await expect(row.locator(icon)).toHaveAttribute(
      "data-react-grab-destination-icon",
      provider.icon,
    );
    await expect
      .poll(() =>
        row.locator(icon).evaluate((element) => {
          const image = element.querySelector("img");
          return image
            ? image.complete && image.naturalWidth > 0
            : Boolean(element.querySelector("svg path[d]"));
        }),
      )
      .toBe(true);
    await row.click();
    await expect(trigger).toHaveAccessibleName(`Grab destination: ${provider.label}`);
    await expect(trigger).toHaveText("");
    await expect(trigger.locator(icon)).toHaveAttribute(
      "data-react-grab-destination-icon",
      provider.icon,
    );
    await expect.poll(geometry).toEqual(initialGeometry);
  }
  await expect(trigger.locator(icon).locator("path")).toHaveAttribute(
    "d",
    ROBOT_2_ICON_PATHS.filled,
  );

  await prompt.fill("Keep this draft while changing destinations.");
  await prompt.click({ trial: true });
  const draftGeometry = await geometry();
  await trigger.click();
  await clipboard.click();
  await expect(trigger).toHaveAccessibleName("Grab destination: Clipboard");
  await expect(prompt).toHaveValue("Keep this draft while changing destinations.");
  await expect.poll(geometry).toEqual(draftGeometry);
});

test("two tabs deliver prompts and PNGs only to their paired conversations across worktrees", async ({
  reactGrab,
  page,
  context,
}) => {
  test.slow();
  const origin = new URL(page.url()).origin;
  const root = await mkdtemp(join(tmpdir(), "grab-session-e2e-"));
  const firstTree = join(root, "toolbar");
  const secondTree = join(root, "sidebar");
  const git = (...args: string[]) => execFileSync("git", args, { stdio: "ignore" });
  git("init", firstTree);
  git(
    "-C",
    firstTree,
    "-c",
    "user.name=Grab Test",
    "-c",
    "user.email=grab@example.test",
    "commit",
    "--allow-empty",
    "-m",
    "fixture",
  );
  git("-C", firstTree, "worktree", "add", "--detach", secondTree);
  const first = startListener("Claude toolbar", origin, firstTree);
  const sessions = [first];
  const ready = async (name: string) => {
    await expect
      .poll(async () => {
        try {
          return await (await fetch(AGENT_DIRECTORY_URL, { headers: { Origin: origin } })).text();
        } catch {
          return "";
        }
      })
      .toContain(name);
  };
  try {
    await ready(first.name);
    const second = startListener("Codex toolbar", origin, firstTree);
    const third = startListener("Cursor sidebar", origin, secondTree);
    sessions.push(second, third);
    await ready(second.name);
    await ready(third.name);
    const otherOrigin = await fetch(AGENT_DIRECTORY_URL, {
      headers: { Origin: "https://unrelated.example" },
    });
    expect(await otherOrigin.json()).toEqual([]);
    const secondTab = await context.newPage();
    await secondTab.goto(third.preview());
    await secondTab.waitForFunction(() => Boolean(window.__REACT_GRAB__));
    await secondTab.goto(origin + "/?view=sidebar");
    await reactGrab.activate();
    const target = page.locator("[data-testid='todo-list'] li:first-child span").first();
    const pen = page.locator('[data-react-grab-toolbar-action="annotate-pen"]');
    const bounds = await target.boundingBox();
    if (!bounds) throw new Error("Missing annotation target");
    await pen.click();
    await page.mouse.move(bounds.x + bounds.width / 4, bounds.y + bounds.height / 2);
    await page.mouse.down();
    await page.mouse.move(bounds.x + (bounds.width * 3) / 4, bounds.y + bounds.height / 2, {
      steps: 8,
    });
    await page.mouse.up();
    await pen.click();
    await reactGrab.hoverUntilSelected("[data-testid='todo-list'] li:first-child span");
    await page.mouse.down();
    await page.mouse.up();
    const trigger = page.getByRole("button", { name: "Grab destination: Clipboard" });
    const pill = page.locator("[data-react-grab-completion]").first();
    const menu = page.getByRole("menu", { name: "Grab destination" });
    const toolbarIcon = page.getByRole("button", { name: "Collapse toolbar" }).locator("svg");
    const destinationChevron = trigger.locator("svg").last();
    const iconGeometry = (icon: typeof toolbarIcon) =>
      icon.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          width: style.width,
          height: style.height,
          path: element.querySelector("path")?.getAttribute("d"),
          color: style.color,
        };
      });
    expect(await iconGeometry(destinationChevron)).toEqual(await iconGeometry(toolbarIcon));
    const initialPill = await pill.boundingBox();
    await trigger.click();
    const firstRecipient = page.getByRole("menuitemradio", { name: /Claude toolbar/ });
    await expect(firstRecipient).toBeVisible();
    await expect(menu.getByRole("menuitemradio", { name: "Copy to clipboard" })).toBeChecked();
    await expect(menu.getByText("Refresh", { exact: true })).toHaveCount(0);
    await expect(menu).toBeInViewport({ ratio: 1 });
    expect(await pill.boundingBox()).toEqual(initialPill);
    await expect
      .poll(async () => {
        const popover = await menu.boundingBox();
        return Boolean(
          popover &&
          initialPill &&
          (popover.y >= initialPill.y + initialPill.height ||
            popover.y + popover.height <= initialPill.y),
        );
      })
      .toBe(true);
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await trigger.press("ArrowDown");
    await expect(firstRecipient).toBeVisible();
    await page.keyboard.press("Home");
    await expect(menu.getByRole("menuitemradio").first()).toBeFocused();
    await page.getByPlaceholder("Optional context").click();
    await expect(menu).toHaveCount(0);
    await trigger.click();
    await firstRecipient.click();
    await grab(secondTab);
    await expect(secondTab.getByPlaceholder("Optional context")).toBeVisible();
    const linkedTrigger = secondTab.getByRole("button", {
      name: "Grab destination: Clipboard",
    });
    await linkedTrigger.click();
    const linkedMenu = secondTab.getByRole("menu", { name: "Grab destination" });
    await expect(linkedMenu.getByRole("menuitemradio").nth(1)).toContainText(third.name);
    await linkedMenu.getByRole("menuitemradio", { name: /Cursor sidebar/ }).click();
    await expect(
      secondTab.getByRole("button", { name: `Grab destination: ${third.name}` }),
    ).toBeVisible();
    const toolbarPrompt = page.getByPlaceholder("Message agent");
    await toolbarPrompt.fill("Widen the toolbar");
    await toolbarPrompt.click({ trial: true });
    const pairedPill = await pill.boundingBox();
    const [fromReader] = await Promise.all([
      first.next(),
      toolbarPrompt.press("Enter"),
      send(secondTab, "Align the sidebar"),
    ]);
    await expect(page.getByText("Request queued", { exact: true })).toBeVisible();
    await expect(secondTab.getByText("Request queued", { exact: true })).toBeVisible();
    expect(first.records.map((record) => record.prompt)).toEqual(["Widen the toolbar"]);
    await expect(pill).not.toContainText("Request queued");
    await expect.poll(() => pill.boundingBox()).toEqual(pairedPill);
    await expect(page.getByText("Request queued", { exact: true })).toHaveCount(0);
    expect(fromReader).toEqual(first.records[0]);
    expect(third.records.map((record) => record.prompt)).toEqual(["Align the sidebar"]);
    expect(second.records).toHaveLength(0);
    expect(first.records[0].content).toContain("span");
    expect(third.records[0].worktree).toMatch(/[/\\]sidebar$/);
    const image = await readFile(first.records[0].imagePath);
    const hasRedAnnotation = await page.evaluate(async (data) => {
      const blob = await (await fetch("data:image/png;base64," + data)).blob();
      const bitmap = await createImageBitmap(blob);
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Cannot inspect the delivered PNG");
      context.drawImage(bitmap, 0, 0);
      const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
      return pixels.some(
        (red, index) =>
          index % 4 === 0 && red > 180 && pixels[index + 1] < 120 && pixels[index + 2] < 120,
      );
    }, image.toString("base64"));
    expect(hasRedAnnotation).toBe(true);

    const directPrompts = ["Send directly to Codex", AGENT_GRAB_DEFAULT_PROMPT];
    const pairedTrigger = page.getByRole("button", { name: "Grab destination: Claude toolbar" });
    const sendToCodex = menu.getByRole("menuitem", { name: /^Send to Codex toolbar/ });
    await toolbarPrompt.fill(directPrompts[0]);
    await pairedTrigger.click();
    await expect(firstRecipient).toBeChecked();
    await expect(sendToCodex).toHaveCSS("width", "24px");
    await expect(sendToCodex).toHaveCSS("height", "24px");
    await sendToCodex.click();
    await expect(page.getByText("Request queued", { exact: true })).toBeVisible();
    await expect(toolbarPrompt).toHaveValue(directPrompts[0]);
    await expect(pairedTrigger).toBeVisible();
    await expect
      .poll(() => second.records.map((record) => record.prompt))
      .toEqual([directPrompts[0]]);

    await toolbarPrompt.fill("");
    await pairedTrigger.click();
    await menu.getByRole("menuitemradio", { name: /Codex toolbar/ }).focus();
    await page.keyboard.press("ArrowDown");
    await expect(sendToCodex).toBeFocused();
    await sendToCodex.press("Enter");
    await expect(page.getByText("Request queued", { exact: true })).toBeVisible();
    await expect.poll(() => second.records.map((record) => record.prompt)).toEqual(directPrompts);
    await expect(toolbarPrompt).toHaveValue("");
    await expect(pairedTrigger).toBeVisible();
    expect(first.records).toHaveLength(1);
    expect(second.records[1].content).toContain("span");

    await page.reload();
    await grab(page);
    // Drop the first receipt after the receiver has accepted the request.
    await page.route(
      /127\.0\.0\.1:\d+\/[0-9a-f-]{36}$/,
      async (route) => {
        await route.fetch();
        await route.abort();
      },
      { times: 1 },
    );
    await send(page, "Same request after a lost receipt");
    await expect(page.getByText(/Couldn’t send/)).toBeVisible();
    await page.getByPlaceholder("Message agent").press("Enter");
    await expect(page.getByText("Request queued", { exact: true })).toBeVisible();
    expect(first.records.map((record) => record.prompt)).toEqual([
      "Widen the toolbar",
      "Same request after a lost receipt",
    ]);

    expect(await first.next(first.records[0].id)).toEqual(first.records[1]);
    await page.getByPlaceholder("Message agent").fill("Keep this draft");
    const stopped = once(first.child, "exit");
    first.child.kill();
    await stopped;
    await expect(page.getByPlaceholder("Optional context")).toHaveValue("Keep this draft");
    await ready(second.name);
    await page.getByRole("button", { name: /^Grab destination:/ }).click();
    await expect(menu.getByRole("menuitemradio", { name: "Copy to clipboard" })).toBeChecked();
    await page.getByRole("menuitemradio", { name: /Codex toolbar/ }).click();
    await page.getByPlaceholder("Message agent").press("Enter");
    await expect(page.getByText("Request queued", { exact: true })).toBeVisible();
    expect(second.records.map((record) => record.prompt)).toEqual([
      ...directPrompts,
      "Keep this draft",
    ]);
    expect(third.records).toHaveLength(1);

    await secondTab.getByRole("button", { name: /^Grab destination:/ }).click();
    await linkedMenu.getByRole("menuitemradio", { name: "Copy to clipboard" }).click();
    await secondTab.reload();
    await grab(secondTab);
    await expect(linkedTrigger).toBeVisible();
    await linkedTrigger.click();
    const offline = once(third.child, "exit");
    third.child.kill();
    await offline;
    await expect(linkedMenu.getByRole("menuitemradio", { name: /Cursor sidebar/ })).toHaveCount(0);
    await expect(linkedMenu.getByRole("menuitemradio", { name: /Codex toolbar/ })).toBeVisible();
    await expect(
      linkedMenu.getByRole("menuitemradio", { name: "Copy to clipboard" }),
    ).toBeChecked();
    await secondTab.keyboard.press("Escape");
    await linkedTrigger.click();
    await expect(linkedMenu.getByRole("menuitemradio", { name: /Codex toolbar/ })).toBeVisible();
    await expect(
      linkedMenu.getByRole("menuitemradio", { name: "Copy to clipboard" }),
    ).toBeChecked();
    await secondTab.keyboard.press("Escape");
    await secondTab.bringToFront();
    const clipboardPrompt = secondTab.getByPlaceholder("Optional context");
    await clipboardPrompt.fill("Clipboard only test");
    await clipboardPrompt.press("Enter");
    await expect
      .poll(() => secondTab.evaluate(() => navigator.clipboard.readText()))
      .toContain("Clipboard only test");
    expect(second.records).toHaveLength(directPrompts.length + 1);
    expect(third.records).toHaveLength(1);

    await expect(clipboardPrompt).toHaveValue("Clipboard only test");
    await linkedTrigger.click();
    await linkedMenu.getByRole("menuitemradio", { name: /Codex toolbar/ }).click();
    const agentPrompt = secondTab.getByPlaceholder("Message agent");
    await expect(agentPrompt).toHaveValue("Clipboard only test");
    expect(second.records).toHaveLength(directPrompts.length + 1);
    await agentPrompt.fill("Updated for Codex");
    await agentPrompt.press("Enter");
    await expect(secondTab.getByText("Request queued", { exact: true })).toBeVisible();
    await expect(agentPrompt).toHaveValue("Updated for Codex");
    expect(second.records.map((record) => record.prompt)).toEqual([
      ...directPrompts,
      "Keep this draft",
      "Updated for Codex",
    ]);

    await secondTab.getByRole("button", { name: /^Grab destination:/ }).click();
    await linkedMenu.getByRole("menuitemradio", { name: "Copy to clipboard" }).click();
    await expect(clipboardPrompt).toHaveValue("Updated for Codex");
    await clipboardPrompt.press("Enter");
    await expect
      .poll(() => secondTab.evaluate(() => navigator.clipboard.readText()))
      .toContain("Updated for Codex");

    // Registration can briefly disappear while the directory changes hosts.
    await page.route(AGENT_DIRECTORY_URL, (route) => route.abort());
    await Promise.all([
      page.waitForResponse(
        (response) =>
          response.request().method() === "OPTIONS" &&
          response.url().endsWith("/" + second.records[0].sessionId) &&
          response.status() === 204,
      ),
      page.bringToFront(),
    ]);
    await expect(page.getByPlaceholder("Message agent")).toBeVisible();
    const lastOffline = once(second.child, "exit");
    second.child.kill();
    await lastOffline;
    await expect(trigger).toBeVisible();
    await page.reload();
    await grab(page);
    await expect(trigger).toBeVisible();
    await trigger.click();
    await expect(menu.getByText("No agent sessions available")).toBeVisible();
    await expect(menu.getByRole("menuitemradio", { name: "Copy to clipboard" })).toBeChecked();
  } finally {
    await Promise.all(
      sessions.map(async ({ child, records }) => {
        if (child.exitCode === null && child.signalCode === null) {
          const stopped = once(child, "exit");
          child.kill();
          await stopped;
        }
        if (records.length)
          await rm(join(records[0].imagePath, ".."), { recursive: true, force: true });
      }),
    );
    await rm(root, { recursive: true, force: true });
  }
});
