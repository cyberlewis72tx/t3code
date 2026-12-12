import {
  ANTIGRAVITY_DEFAULT_MODEL,
  DEFAULT_SERVER_SETTINGS,
  type EnvironmentId,
  type ModelSelection,
  type ProviderDriverKind,
  type ServerProviderModel,
} from "@t3tools/contracts";
import { createModelSelection } from "@t3tools/shared/model";
import { msg } from "gt-react";

import { stackedThreadToast, toastManager } from "~/components/ui/toast";
import { type ComposerThreadTarget, useComposerDraftStore } from "~/composerDraftStore";
import { getClientSettings, mergeEnvironmentSettings } from "~/hooks/useSettings";
import { m } from "~/i18n/messages";
import { getAppModelOptionsForInstance } from "~/modelSelection";
import { isProviderInstancePickerReady, type ProviderInstanceEntry } from "~/providerInstances";
import { appAtomRegistry } from "~/rpc/atomRegistry";
import { serverEnvironment } from "~/state/server";
import { classifyAsk, describeRoute, rankModels } from "./autoRouting";
import { readAutoRoutingMode } from "./autoRoutingMode";

interface RoutableSendContext {
  readonly selectedModelSelection: ModelSelection;
  readonly multipleModelSelections: ReadonlyArray<ModelSelection> | null;
  readonly selectedProvider: ProviderDriverKind;
  readonly selectedModel: string;
  readonly selectedProviderModels: ReadonlyArray<ServerProviderModel>;
  readonly selectedPromptEffort: string | null;
}

/**
 * In Auto mode, a new thread starts on the routing table's top available model for its ask.
 * A model the user picked by hand for this draft always wins.
 */
export function applyAutoRouting<Context extends RoutableSendContext>(
  context: Context,
  input: {
    readonly prompt: string;
    readonly environmentId: EnvironmentId;
    readonly providerInstanceEntries: ReadonlyArray<ProviderInstanceEntry>;
    readonly composerDraftTarget: ComposerThreadTarget;
    readonly isNewThread: boolean;
    readonly editingQueuedRun: boolean;
  },
): Context {
  if (
    readAutoRoutingMode() !== "auto" ||
    !input.isNewThread ||
    input.editingQueuedRun ||
    context.multipleModelSelections !== null ||
    useComposerDraftStore.getState().getComposerDraft(input.composerDraftTarget)
      ?.modelSelectionExplicit === true
  ) {
    return context;
  }
  const route = classifyAsk(input.prompt);
  if (route === null) return context;
  const settings = mergeEnvironmentSettings(
    appAtomRegistry.get(serverEnvironment.settingsValueAtom(input.environmentId)) ??
      DEFAULT_SERVER_SETTINGS,
    getClientSettings(),
  );
  const entries = input.providerInstanceEntries.filter(isProviderInstancePickerReady);
  const { best } = rankModels(
    route.row,
    entries.flatMap((entry) =>
      getAppModelOptionsForInstance(settings, entry)
        .filter((option) => option.slug !== ANTIGRAVITY_DEFAULT_MODEL)
        .map((option) => ({
          key: `${entry.instanceId}/${option.slug}`,
          slug: option.slug,
          name: option.name,
          driverKind: entry.driverKind,
          instanceId: entry.instanceId,
          blocked: option.isUnavailable === true,
        })),
    ),
  );
  const entry = best && entries.find((candidate) => candidate.instanceId === best.instanceId);
  if (
    !best ||
    !entry ||
    (best.instanceId === context.selectedModelSelection.instanceId &&
      best.slug === context.selectedModel)
  ) {
    return context;
  }
  toastManager.add(
    stackedThreadToast({
      type: "info",
      title: m(msg`Auto routing: ${{ model: best.name }}`),
      description: m(
        msg`${{ route: describeRoute(route) }}. Pick a model yourself to keep your own choice.`,
      ),
    }),
  );
  return {
    ...context,
    selectedModelSelection: createModelSelection(best.instanceId, best.slug),
    selectedProvider: entry.driverKind,
    selectedModel: best.slug,
    selectedProviderModels: entry.models,
    selectedPromptEffort: null,
  };
}
