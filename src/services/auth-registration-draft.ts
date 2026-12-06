
type RegistrationDraft = {
  name: string;
  email: string;
  password: string;
};

let registrationDraft: RegistrationDraft | null = null;

export const saveRegistrationDraft = (draft: RegistrationDraft) => {
  registrationDraft = draft;
};

export const getRegistrationDraft = () => {
  return registrationDraft;
};

export const clearRegistrationDraft = () => {
  registrationDraft = null;
};
