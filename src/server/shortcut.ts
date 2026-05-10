import bplistCreator from "bplist-creator";

const DEFAULT_CLIENT_VERSION = "3036.0.4";

type ShortcutDictionaryItem = {
  WFItemType: number;
  WFKey: unknown;
  WFValue: unknown;
};

function textTokenString(value: string) {
  return {
    Value: { string: value },
    WFSerializationType: "WFTextTokenString"
  };
}

function dictionaryValue(value: unknown) {
  if (value && typeof value === "object" && "WFSerializationType" in value) {
    return value;
  }

  return textTokenString(String(value));
}

function dictionaryItem(key: string, value: unknown): ShortcutDictionaryItem {
  return {
    WFItemType: 0,
    WFKey: textTokenString(key),
    WFValue: dictionaryValue(value)
  };
}

function extensionInputTextToken() {
  return {
    Value: {
      string: "￼",
      attachmentsByRange: {
        "{0, 1}": {
          Type: "ExtensionInput"
        }
      }
    },
    WFSerializationType: "WFTextTokenString"
  };
}

function textAction(text: string) {
  return {
    WFWorkflowActionIdentifier: "is.workflow.actions.gettext",
    WFWorkflowActionParameters: {
      WFTextActionText: text
    }
  };
}

function downloadUrlAction(params: { apiUrl: string; bearerToken: string }) {
  return {
    WFWorkflowActionIdentifier: "is.workflow.actions.downloadurl",
    WFWorkflowActionParameters: {
      Advanced: true,
      ShowHeaders: true,
      WFHTTPMethod: "POST",
      WFHTTPBodyType: "JSON",
      WFURL: params.apiUrl,
      WFHTTPHeaders: {
        Value: {
          WFDictionaryFieldValueItems: [
            dictionaryItem("Content-Type", "application/json"),
            dictionaryItem("Authorization", `Bearer ${params.bearerToken}`)
          ]
        },
        WFSerializationType: "WFDictionaryFieldValue"
      },
      WFJSONValues: {
        Value: {
          WFDictionaryFieldValueItems: [dictionaryItem("raw_text", extensionInputTextToken())]
        },
        WFSerializationType: "WFDictionaryFieldValue"
      }
    }
  };
}

export function buildCardServiceShortcut(params: {
  shortcutName: string;
  apiUrl: string;
  bearerToken: string;
}): Buffer {
  const shortcut = {
    WFWorkflowActions: [
      textAction(`${params.shortcutName}\n씀씀이 결제 문자 전송`),
      downloadUrlAction({
        apiUrl: params.apiUrl,
        bearerToken: params.bearerToken
      })
    ],
    WFWorkflowClientVersion: DEFAULT_CLIENT_VERSION,
    WFWorkflowHasOutputFallback: false,
    WFWorkflowIcon: {
      WFWorkflowIconGlyphNumber: 59511,
      WFWorkflowIconStartColor: 4282601983
    },
    WFWorkflowImportQuestions: [],
    WFWorkflowInputContentItemClasses: ["WFStringContentItem"],
    WFWorkflowName: params.shortcutName,
    WFWorkflowTypes: []
  };

  return bplistCreator(shortcut);
}
