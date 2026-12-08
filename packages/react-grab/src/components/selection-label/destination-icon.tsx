import { createMemo, For, Show, type Component } from "solid-js";
import { AGENT_DESTINATION_ICON_SIZE_PX } from "../../constants.js";
import { CLIPBOARD_ICON_PATHS, ROBOT_2_ICON_PATHS } from "../../material-icon-paths.js";
import { MaterialIcon } from "../icons/material-icon.js";

interface DestinationIconProps {
  sessionLabel?: string;
  isFilled?: boolean;
}

interface AgentLogoPath {
  d: string;
  fill?: string;
  fillRule?: "evenodd" | "nonzero";
}

interface AgentLogo {
  name: string;
  labelPattern: RegExp;
  viewBox?: string;
  paths?: readonly AgentLogoPath[];
  src?: string;
}

const AGENT_LOGOS: readonly AgentLogo[] = [
  {
    name: "codex",
    labelPattern: /^(?:openai[ -]+)?codex\b/i,
    src: "data:image/png;base64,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",
  },
  {
    name: "claude",
    labelPattern: /^(?:anthropic[ -]+)?claude\b/i,
    viewBox: "-16 -16 132 132",
    paths: [
      {
        d: "m19.6 66.5 19.7-11 .3-1-.3-.5h-1l-3.3-.2-11.2-.3L14 53l-9.5-.5-2.4-.5L0 49l.2-1.5 2-1.3 2.9.2 6.3.5 9.5.6 6.9.4L38 49.1h1.6l.2-.7-.5-.4-.4-.4L29 41l-10.6-7-5.6-4.1-3-2-1.5-2-.6-4.2 2.7-3 3.7.3.9.2 3.7 2.9 8 6.1L37 36l1.5 1.2.6-.4.1-.3-.7-1.1L33 25l-6-10.4-2.7-4.3-.7-2.6c-.3-1-.4-2-.4-3l3-4.2L28 0l4.2.6L33.8 2l2.6 6 4.1 9.3L47 29.9l2 3.8 1 3.4.3 1h.7v-.5l.5-7.2 1-8.7 1-11.2.3-3.2 1.6-3.8 3-2L61 2.6l2 2.9-.3 1.8-1.1 7.7L59 27.1l-1.5 8.2h.9l1-1.1 4.1-5.4 6.9-8.6 3-3.5L77 13l2.3-1.8h4.3l3.1 4.7-1.4 4.9-4.4 5.6-3.7 4.7-5.3 7.1-3.2 5.7.3.4h.7l12-2.6 6.4-1.1 7.6-1.3 3.5 1.6.4 1.6-1.4 3.4-8.2 2-9.6 2-14.3 3.3-.2.1.2.3 6.4.6 2.8.2h6.8l12.6 1 3.3 2 1.9 2.7-.3 2-5.1 2.6-6.8-1.6-16-3.8-5.4-1.3h-.8v.4l4.6 4.5 8.3 7.5L89 80.1l.5 2.4-1.3 2-1.4-.2-9.2-7-3.6-3-8-6.8h-.5v.7l1.8 2.7 9.8 14.7.5 4.5-.7 1.4-2.6 1-2.7-.6-5.8-8-6-9-4.7-8.2-.5.4-2.9 30.2-1.3 1.5-3 1.2-2.5-2-1.4-3 1.4-6.2 1.6-8 1.3-6.4 1.2-7.9.7-2.6v-.2H49L43 72l-9 12.3-7.2 7.6-1.7.7-3-1.5.3-2.8L24 86l10-12.8 6-7.9 4-4.6-.1-.5h-.3L17.2 77.4l-4.7.6-2-2 .2-3 1-1 8-5.5Z",
        fill: "#d97757",
      },
    ],
  },
  {
    name: "cursor",
    labelPattern: /^cursor\b/i,
    viewBox: "-133.914 -80.047 734.568 734.568",
    paths: [
      {
        d: "M457.43,125.94L244.42,2.96c-6.84-3.95-15.28-3.95-22.12,0L9.3,125.94c-5.75,3.32-9.3,9.46-9.3,16.11v247.99c0,6.65,3.55,12.79,9.3,16.11l213.01,122.98c6.84,3.95,15.28,3.95,22.12,0l213.01-122.98c5.75-3.32,9.3-9.46,9.3-16.11v-247.99c0-6.65-3.55-12.79-9.3-16.11h-.01ZM444.05,151.99l-205.63,356.16c-1.39,2.4-5.06,1.42-5.06-1.36v-233.21c0-4.66-2.49-8.97-6.53-11.31L24.87,145.67c-2.4-1.39-1.42-5.06,1.36-5.06h411.26c5.84,0,9.49,6.33,6.57,11.39h-.01Z",
      },
    ],
  },
  {
    name: "copilot",
    labelPattern: /^(?:github[ -]+)?copilot\b/i,
    viewBox: "-2 -2 28 28",
    paths: [
      {
        d: "M23.922 16.992c-.861 1.495-5.859 5.023-11.922 5.023-6.063 0-11.061-3.528-11.922-5.023A.641.641 0 0 1 0 16.736v-2.869a.841.841 0 0 1 .053-.22c.372-.935 1.347-2.292 2.605-2.656.167-.429.414-1.055.644-1.517a10.195 10.195 0 0 1-.052-1.086c0-1.331.282-2.499 1.132-3.368.397-.406.89-.717 1.474-.952 1.399-1.136 3.392-2.093 6.122-2.093 2.731 0 4.767.957 6.166 2.093.584.235 1.077.546 1.474.952.85.869 1.132 2.037 1.132 3.368 0 .368-.014.733-.052 1.086.23.462.477 1.088.644 1.517 1.258.364 2.233 1.721 2.605 2.656a.832.832 0 0 1 .053.22v2.869a.641.641 0 0 1-.078.256ZM12.172 11h-.344a4.323 4.323 0 0 1-.355.508C10.703 12.455 9.555 13 7.965 13c-1.725 0-2.989-.359-3.782-1.259a2.005 2.005 0 0 1-.085-.104L4 11.741v6.585c1.435.779 4.514 2.179 8 2.179 3.486 0 6.565-1.4 8-2.179v-6.585l-.098-.104s-.033.045-.085.104c-.793.9-2.057 1.259-3.782 1.259-1.59 0-2.738-.545-3.508-1.492a4.323 4.323 0 0 1-.355-.508h-.016.016Zm.641-2.935c.136 1.057.403 1.913.878 2.497.442.544 1.134.938 2.344.938 1.573 0 2.292-.337 2.657-.751.384-.435.558-1.15.558-2.361 0-1.14-.243-1.847-.705-2.319-.477-.488-1.319-.862-2.824-1.025-1.487-.161-2.192.138-2.533.529-.269.307-.437.808-.438 1.578v.021c0 .265.021.562.063.893Zm-1.626 0c.042-.331.063-.628.063-.894v-.02c-.001-.77-.169-1.271-.438-1.578-.341-.391-1.046-.69-2.533-.529-1.505.163-2.347.537-2.824 1.025-.462.472-.705 1.179-.705 2.319 0 1.211.175 1.926.558 2.361.365.414 1.084.751 2.657.751 1.21 0 1.902-.394 2.344-.938.475-.584.742-1.44.878-2.497Z",
      },
      {
        d: "M14.5 14.25a1 1 0 0 1 1 1v2a1 1 0 0 1-2 0v-2a1 1 0 0 1 1-1Zm-5 0a1 1 0 0 1 1 1v2a1 1 0 0 1-2 0v-2a1 1 0 0 1 1-1Z",
      },
    ],
  },
  {
    name: "gemini",
    labelPattern: /^(?:google[ -]+)?gemini\b/i,
    src: "data:image/png;base64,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",
  },
  {
    name: "rovo-dev",
    labelPattern: /^rovo[ -]+dev\b/i,
    viewBox: "-10.33 -7.5 70 70",
    paths: [
      {
        d: "M21.519 0.843677C23.4682 -0.281225 25.8698 -0.281226 27.819 0.843676L46.189 11.445C48.1382 12.5699 49.339 14.6488 49.339 16.8986V38.1014C49.339 40.3512 48.1382 42.4301 46.189 43.555L27.819 54.1563C25.8698 55.2812 23.4683 55.2812 21.519 54.1563L3.14902 43.555C1.1998 42.4301 -0.000976562 40.3512 -0.000976562 38.1014V16.8986C-0.000976562 14.6488 1.1998 12.5699 3.14902 11.445L21.519 0.843677Z",
        fill: "#94C748",
      },
      {
        d: "M20.3318 13.9697L12.5293 18.4735C11.4398 19.0997 10.7715 20.2571 10.7715 21.5144V33.4974C10.7715 34.7498 11.4437 35.9122 12.5301 36.5388L14.38 37.6066L22.9098 42.5303C23.9767 43.1456 25.2896 43.1566 26.3652 42.563C26.3847 42.5479 26.4054 42.5339 26.4274 42.5213C27.1938 42.0792 27.7543 41.3703 28.0178 40.5513C28.1251 40.2128 28.1818 39.8551 28.1818 39.4889V34.8472L23.6669 32.2422L22.3659 31.4916C20.9377 30.6703 20.0613 29.152 20.0613 27.5059V15.5229C20.0613 15.0387 20.1379 14.5649 20.2823 14.1165C20.298 14.0672 20.3145 14.0183 20.3318 13.9697Z",
        fill: "#101214",
        fillRule: "evenodd",
      },
      {
        d: "M26.4285 12.47C25.3616 11.8546 24.0488 11.8437 22.9731 12.4373C22.9537 12.4524 22.9305 12.4678 22.9085 12.4805C22.1429 12.9228 21.5833 13.6315 21.3202 14.4501C21.2132 14.7883 21.1566 15.1456 21.1566 15.5114V20.1531L25.5317 22.6774L26.9728 23.5089C28.4013 24.3301 29.277 25.8482 29.277 27.4944V39.4774C29.277 39.9623 29.2003 40.4367 29.0554 40.8857C29.0399 40.9343 29.0236 40.9826 29.0066 41.0306L36.809 36.5268C37.8986 35.9005 38.5669 34.7432 38.5669 33.4859V21.5029C38.5669 20.2505 37.8945 19.088 36.8082 18.4614L34.8186 17.313L26.4285 12.47Z",
        fill: "#101214",
        fillRule: "evenodd",
      },
    ],
  },
];

export const DestinationIcon: Component<DestinationIconProps> = (props) => {
  const isClipboard = () => props.sessionLabel === undefined;
  const agentLogo = createMemo(() => {
    const label = props.sessionLabel?.trimStart();
    return label ? AGENT_LOGOS.find((logo) => logo.labelPattern.test(label)) : undefined;
  });

  return (
    <span
      aria-hidden="true"
      data-react-grab-destination-icon={
        agentLogo()?.name ?? (isClipboard() ? "clipboard" : "robot")
      }
      class="inline-flex shrink-0 text-[var(--rg-text-primary-85)]"
    >
      <Show
        when={agentLogo()}
        fallback={
          <MaterialIcon
            paths={isClipboard() ? CLIPBOARD_ICON_PATHS : ROBOT_2_ICON_PATHS}
            size={AGENT_DESTINATION_ICON_SIZE_PX}
            isFilled={props.isFilled}
          />
        }
      >
        {(logo) => (
          <Show
            when={logo().src}
            fallback={
              <svg
                width={AGENT_DESTINATION_ICON_SIZE_PX}
                height={AGENT_DESTINATION_ICON_SIZE_PX}
                viewBox={logo().viewBox}
                fill="currentColor"
              >
                <For each={logo().paths}>
                  {(path) => <path d={path.d} fill={path.fill} fill-rule={path.fillRule} />}
                </For>
              </svg>
            }
          >
            {(src) => (
              <img
                src={src()}
                alt=""
                width={AGENT_DESTINATION_ICON_SIZE_PX}
                height={AGENT_DESTINATION_ICON_SIZE_PX}
                class="object-contain"
              />
            )}
          </Show>
        )}
      </Show>
    </span>
  );
};
