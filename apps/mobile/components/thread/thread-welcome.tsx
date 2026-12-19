import { chatStarters, chatWelcomeTitle } from "@bubbots/i18n/chat-welcome";
import { StyleSheet, Text, View } from "react-native";
import { offerComposerText } from "../../lib/composer/composer-offer";
import { useMobileTokens } from "../../lib/native/native";
import { NativeActionButton } from "../native/native-action-button";
import { BubPortrait } from "../ui/bub-portrait";

const styles = StyleSheet.create({
  welcome: { alignItems: "center", gap: 12, paddingVertical: 20 },
  title: { fontSize: 28, fontWeight: "600", textAlign: "center" },
  starters: { alignSelf: "stretch", gap: 6 },
});

export function ThreadWelcome({
  threadKey,
  name,
  showStarters,
}: {
  threadKey: string;
  name: string;
  showStarters: boolean;
}) {
  const tokens = useMobileTokens();
  return (
    <View style={styles.welcome}>
      <BubPortrait size={104} />
      <Text accessibilityRole="header" style={[styles.title, { color: tokens.foreground }]}>
        {chatWelcomeTitle(name)}
      </Text>
      {showStarters ? (
        <View style={styles.starters}>
          {Object.entries(chatStarters()).map(([id, text]) => (
            <NativeActionButton
              key={id}
              label={text}
              prominence="secondary"
              fill
              onPress={() => offerComposerText(threadKey, text)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}
