import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type AuthStackParamList = {
  Welcome: undefined;
  SignIn: undefined;
  SignUp: undefined;
};

export type ParentStackParamList = {
  Dashboard: undefined;
  ChildProfileForm: undefined;
  Alerts: undefined;
  Summaries: { childId: string; childName: string };
};

export type ChildStackParamList = {
  Companion: undefined;
  Map: undefined;
};

export type AuthScreenProps<T extends keyof AuthStackParamList> = NativeStackScreenProps<
  AuthStackParamList,
  T
>;

export type ParentScreenProps<T extends keyof ParentStackParamList> = NativeStackScreenProps<
  ParentStackParamList,
  T
>;

export type ChildStackScreenProps<T extends keyof ChildStackParamList> = NativeStackScreenProps<
  ChildStackParamList,
  T
>;
