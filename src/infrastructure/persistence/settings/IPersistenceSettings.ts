export interface PersistenceSettingsProps {
  mongoURI: string;
  swagger_API: string;
  SSL: string;
  NGINX: string;
  HEROKU_NGINX: string;
  XSTORAGE: string;
  HEROKU_RELEASE_CREATED_AT: string;
  HEROKU_BUILD_COMMIT: string;
  START_TIME: string;
}

export default interface IPersistenceSettings {
  get(): PersistenceSettingsProps;
}
