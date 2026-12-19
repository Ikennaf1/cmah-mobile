import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'cmah_access_token';

export const tokenStorage = {
  async getToken() {
    return SecureStore.getItemAsync(TOKEN_KEY);
  },

  async setToken(token) {
    return SecureStore.setItemAsync(TOKEN_KEY, token);
  },

  async removeToken() {
    return SecureStore.deleteItemAsync(TOKEN_KEY);
  },
};
