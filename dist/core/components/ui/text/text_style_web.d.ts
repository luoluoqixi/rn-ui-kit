import type { CSSProperties } from "react";
import { type StyleProp, type TextStyle, type ViewStyle } from "react-native";
type WebStyleInput = {
    [Key in keyof TextStyle | keyof ViewStyle]?: (Key extends keyof TextStyle ? TextStyle[Key] : never) | (Key extends keyof ViewStyle ? ViewStyle[Key] : never);
};
/** Normalize the shared RN text-style shortcuts at the DOM boundary. */
export declare function textWebStyle(style?: StyleProp<WebStyleInput>): CSSProperties;
export {};
