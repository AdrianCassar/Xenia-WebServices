import { ConsoleLogger } from '@nestjs/common';
import IpAddress from '../value-objects/IpAddress';
import MacAddress from '../value-objects/MacAddress';
import SessionFlags from '../value-objects/SessionFlags';
import SessionId from '../value-objects/SessionId';
import TitleId from '../value-objects/TitleId';
import Xuid from '../value-objects/Xuid';
import Property, {
  X_USER_DATA_TYPE,
  XProperty,
} from '../value-objects/Property';
import { Table } from 'console-table-printer';
import { gunzipSync } from 'zlib';
import { XMLParser } from 'fast-xml-parser';
import { XboxLiveSubmissionProjectXML } from 'src/domain/value-objects/XLast';

interface SessionProps {
  id: SessionId;
  titleId: TitleId;
  xuid: Xuid;
  title: string;
  mediaId: string;
  version: string;
  flags: SessionFlags;
  hostAddress: IpAddress;
  macAddress: MacAddress;
  publicSlotsCount: number;
  privateSlotsCount: number;
  port: number;
  players: Map<string, boolean>;
  deleted: boolean;
  context: Map<string, number>;
  properties: Array<Property>;
  migration?: SessionId;
  xlast_src?: string;
  createdAt?: Date;
}

interface CreateProps {
  id: SessionId;
  titleId: TitleId;
  xuid: Xuid;
  title: string;
  mediaId: string;
  version: string;
  flags: SessionFlags;
  hostAddress: IpAddress;
  macAddress: MacAddress;
  publicSlotsCount: number;
  privateSlotsCount: number;
  port: number;
  xlast_src: string;
}

interface ModifyProps {
  flags: SessionFlags;
  publicSlotsCount: number;
  privateSlotsCount: number;
}

interface CreateMigrationProps {
  session: Session;
  xuid: Xuid;
  hostAddress: IpAddress;
  macAddress: MacAddress;
  port: number;
}

interface ContextProps {
  context: Array<{ contextId: number; value: number }>;
}
interface PropertyProps {
  properties: Array<Property>;
}
interface JoinProps {
  members: Map<Xuid, boolean>;
}

interface LeaveProps {
  xuids: Xuid[];
}

export default class Session {
  private readonly props: SessionProps;

  private _availablePublicSlots: number = 0;
  private _availablePrivateSlots: number = 0;
  private _logger: ConsoleLogger = new ConsoleLogger('Session');

  public constructor(props: SessionProps) {
    this.props = props;

    // Set available slots
    const players = Array.from(this.players.values());

    const num_private_slots = players.filter((value) => value === true).length;
    const num_public_slots = players.filter((value) => value === false).length;

    this._availablePrivateSlots = Math.max(
      0,
      this.privateSlotsCount - num_private_slots,
    );

    this._availablePublicSlots = Math.max(
      0,
      this.publicSlotsCount - num_public_slots,
    );

    this._logger.setContext(`Session - ${props.id.value.toUpperCase()}`);
  }

  public static create(props: CreateProps) {
    return new Session({
      ...props,
      players: new Map<string, boolean>(),
      deleted: false,
      context: new Map<string, number>(),
      properties: new Array<Property>(),
    });
  }

  public static GenerateSessionId() {
    const rnd_value = Math.floor(Math.random() * Number.MAX_SAFE_INTEGER);

    const session_id_value =
      (BigInt(0x80) << BigInt(56)) |
      (BigInt(rnd_value) & BigInt(0x00ffffffffffffffn));

    const id_hex_string = session_id_value.toString(16);
    const session_id = id_hex_string.padEnd(16, '0');

    return session_id;
  }

  public static createMigration(props: CreateMigrationProps) {
    if (props.session.players.size > 0) {
      // Remove old host from migrated session
      if (props.session.xuid) {
        props.session.players.delete(props.session.xuid.value);
      }
    }

    // The new host sends its own.
    const properties = props.session.properties.filter(
      (prop) =>
        prop.id !== XProperty.GAMER_PUID &&
        prop.id !== XProperty.GAMER_HOSTNAME,
    );

    const newSession = new Session({
      ...props.session.props,
      properties,
      id: new SessionId(this.GenerateSessionId()),
      xuid: props.xuid,
      hostAddress: props.hostAddress,
      macAddress: props.macAddress,
      port: props.port,
      deleted: false,
    });

    props.session.props.migration = newSession.id;

    newSession.availablePrivateSlots = props.session.availablePrivateSlots;
    newSession.availablePublicSlots = props.session.availablePublicSlots;

    return newSession;
  }

  public addContext(props: ContextProps) {
    props.context.forEach((entry) => {
      this.props.context.set(entry.contextId.toString(16), entry.value);
    });
  }

  public addProperties(props: PropertyProps) {
    props.properties.forEach((entry) => {
      const prop_index = this.props.properties.findIndex(
        (prop) => prop.id == entry.id,
      );

      // Update property if it already exists.
      if (prop_index != -1) {
        const old_prop = this.props.properties[prop_index];

        if (!entry.getData().equals(old_prop.getData())) {
          this.props.properties[prop_index] = entry;
        }
      } else {
        this.props.properties.push(entry);
      }
    });
  }

  public modify(props: ModifyProps) {
    this.props.flags = props.flags;

    const num_private_slots: number = Math.max(
      0,
      this.props.privateSlotsCount - this._availablePrivateSlots,
    );

    const num_public_slots: number = Math.max(
      0,
      this.props.publicSlotsCount - this._availablePublicSlots,
    );

    this.props.privateSlotsCount = props.privateSlotsCount;
    this.props.publicSlotsCount = props.publicSlotsCount;

    // Update available slots
    this._availablePrivateSlots = Math.max(
      0,
      this.props.privateSlotsCount - num_private_slots,
    );

    this._availablePublicSlots = Math.max(
      0,
      this.props.publicSlotsCount - num_public_slots,
    );
  }

  public join(props: JoinProps) {
    props.members.forEach((IsPrivate: boolean, xuid: Xuid) => {
      this.players.set(xuid.value, IsPrivate);

      if (IsPrivate) {
        this._availablePrivateSlots = Math.max(
          0,
          this._availablePrivateSlots - 1,
        );
      } else {
        this._availablePublicSlots = Math.max(
          0,
          this._availablePublicSlots - 1,
        );
      }

      this._logger.verbose(
        `Player Joining:: XUID: ${xuid.value} IsPrivate: ${IsPrivate ? 'true' : 'false'}`,
      );

      this._logger.verbose(
        `AvailablePrivateSlots: ${this.availablePrivateSlots}`,
      );

      this._logger.verbose(
        `AvailablePublicSlots: ${this.availablePublicSlots}`,
      );
    });
  }

  public leave(props: LeaveProps) {
    for (const xuid of Array.from(props.xuids)) {
      if (!this.players.has(xuid.value)) {
        continue;
      }

      const IsPrivate: boolean = this.players.get(xuid.value);

      this.players.delete(xuid.value);

      if (IsPrivate) {
        this._availablePrivateSlots = Math.min(
          this.privateSlotsCount,
          this._availablePrivateSlots + 1,
        );
      } else {
        this._availablePublicSlots = Math.min(
          this.publicSlotsCount,
          this._availablePublicSlots + 1,
        );
      }

      this._logger.verbose(
        `Player Leaving:: XUID: ${xuid.value} IsPrivate: ${IsPrivate ? 'true' : 'false'}`,
      );

      this._logger.verbose(
        `AvailablePrivateSlots: ${this.availablePrivateSlots}`,
      );

      this._logger.verbose(
        `AvailablePublicSlots: ${this.availablePublicSlots}`,
      );
    }
  }

  public delete() {
    this.props.deleted = true;
  }

  get id() {
    return this.props.id;
  }

  get titleId() {
    return this.props.titleId;
  }

  get xuid() {
    return this.props.xuid;
  }

  get title() {
    return this.props.title;
  }

  get mediaId() {
    return this.props.mediaId;
  }

  get version() {
    return this.props.version;
  }

  get hostAddress() {
    return this.props.hostAddress;
  }

  get flags() {
    return this.props.flags;
  }

  get publicSlotsCount() {
    return this.props.publicSlotsCount;
  }

  get privateSlotsCount() {
    return this.props.privateSlotsCount;
  }

  get availablePublicSlots() {
    return this._availablePublicSlots;
  }

  set availablePublicSlots(publicSlots: number) {
    this._availablePublicSlots = Math.max(0, publicSlots);
  }

  get availablePrivateSlots() {
    return this._availablePrivateSlots;
  }

  set availablePrivateSlots(privateSlots: number) {
    this._availablePrivateSlots = Math.max(0, privateSlots);
  }

  get filledPublicSlots() {
    return this.publicSlotsCount - this.availablePublicSlots;
  }

  get filledPrivateSlots() {
    return this.privateSlotsCount - this.availablePrivateSlots;
  }

  get totalSlots() {
    return this.publicSlotsCount + this.privateSlotsCount;
  }

  get isfull() {
    return this.availablePublicSlots == 0 && this.availablePrivateSlots == 0;
  }

  get macAddress() {
    return this.props.macAddress;
  }

  get port() {
    return this.props.port;
  }

  get players() {
    return this.props.players;
  }

  get deleted() {
    return this.props.deleted;
  }

  get migration() {
    return this.props.migration;
  }

  get context() {
    return this.props.context;
  }

  get properties() {
    return this.props.properties;
  }

  get xlast_src() {
    return this.props.xlast_src;
  }

  get createdAt() {
    return this.props.createdAt;
  }

  GetXLastSource(): XboxLiveSubmissionProjectXML {
    if (!this.props.xlast_src) {
      return undefined;
    }

    const compressed_xlast_src: Buffer<ArrayBuffer> = Buffer.from(
      this.props.xlast_src,
      'base64',
    );

    // Clients only send the Matchmaking section of the XLast, wrapped in
    // XboxLiveSubmissionProject/GameConfigProject.
    let decompressed_xlast_src: string;

    try {
      decompressed_xlast_src =
        gunzipSync(compressed_xlast_src).toString('utf16le');
    } catch {
      this._logger.error(`Invalid XLast Source!`);
      return undefined;
    }

    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '',
      parseTagValue: true,
      parseAttributeValue: true,

      isArray: (_tagName, jPath, _isParentXmlGroup, _isAttribute) => {
        const unboundedPaths = [
          'XboxLiveSubmissionProject.GameConfigProject.LocalizedStrings.SupportedLocale',
          'XboxLiveSubmissionProject.GameConfigProject.LocalizedStrings.LocalizedString',
          'XboxLiveSubmissionProject.GameConfigProject.LocalizedStrings.LocalizedString.Translation',
          'XboxLiveSubmissionProject.GameConfigProject.Privileges.Privilege',
          'XboxLiveSubmissionProject.GameConfigProject.GameModes.GameMode',
          'XboxLiveSubmissionProject.GameConfigProject.Contexts.Context',
          'XboxLiveSubmissionProject.GameConfigProject.Contexts.Context.ContextValue',
          'XboxLiveSubmissionProject.GameConfigProject.Images.Image',
          'XboxLiveSubmissionProject.GameConfigProject.Achievements.Achievement',
          'XboxLiveSubmissionProject.GameConfigProject.AvatarItems.AvatarItem',
          'XboxLiveSubmissionProject.GameConfigProject.Properties.Property',
          'XboxLiveSubmissionProject.GameConfigProject.Presence.PresenceMode',
          'XboxLiveSubmissionProject.GameConfigProject.StatsViews.StatsView',
          'XboxLiveSubmissionProject.GameConfigProject.StatsViews.StatsView.Columns.Field',
          'XboxLiveSubmissionProject.GameConfigProject.StatsViewMasters.StatsView',
          'XboxLiveSubmissionProject.GameConfigProject.StatsViewMasters.StatsView.Columns.Field',
          'XboxLiveSubmissionProject.GameConfigProject.Matchmaking.Schema.Attribute',
          'XboxLiveSubmissionProject.GameConfigProject.Matchmaking.Constants.Constant',
          'XboxLiveSubmissionProject.GameConfigProject.Matchmaking.Queries.Query',
          'XboxLiveSubmissionProject.GameConfigProject.Matchmaking.Queries.Query.Parameters.Parameter',
          'XboxLiveSubmissionProject.GameConfigProject.Matchmaking.Queries.Query.Filters.Filter',
          'XboxLiveSubmissionProject.GameConfigProject.Matchmaking.Queries.Query.SortOperations.SortOperation',
          'XboxLiveSubmissionProject.GameConfigProject.Matchmaking.Queries.Query.Returns.Return',
          'XboxLiveSubmissionProject.GameConfigProject.ProductInformation.Rating',
          'XboxLiveSubmissionProject.GameConfigProject.ProductInformation.Genre',
          'XboxLiveSubmissionProject.GameConfigProject.ProductInformation.Feature',
          'XboxLiveSubmissionProject.GameConfigProject.ProductInformation.Platform',
          'XboxLiveSubmissionProject.GameConfigProject.GamerPictures.Picture',
          'XboxLiveSubmissionProject.GameConfigProject.FriendStatsViews.FriendStatsView',
        ];

        return unboundedPaths.includes(String(jPath));
      },
    });

    let xml_document: XboxLiveSubmissionProjectXML;

    try {
      xml_document = parser.parse(
        decompressed_xlast_src,
      ) as XboxLiveSubmissionProjectXML;
    } catch {
      this._logger.error(`Invalid XLast Source!`);
    }

    return xml_document;
  }

  get propertiesStringArray() {
    let properties: Array<string> = this.props.properties.map((prop) => {
      return prop.toString();
    });

    const contexts: Array<string> = Array.from(this.context).map(
      ([id, value]) => {
        const serialized_context: string = Property.SerializeContextToBase64(
          Number(`0x${id}`),
          value,
        );

        return serialized_context;
      },
    );

    properties = properties.concat(contexts);

    return properties;
  }

  get propertiesComplete(): Array<Property> {
    const properties: Array<Property> = this.propertiesStringArray.map(
      (prop) => {
        return new Property(prop.toString());
      },
    );

    return properties;
  }

  get propertyHostGamerName() {
    const GAMER_HOSTNAME = this.props.properties.find((prop) => {
      return prop.id == XProperty.GAMER_HOSTNAME;
    });

    return GAMER_HOSTNAME;
  }

  get propertyPUID() {
    const PUID = this.props.properties.find((prop) => {
      return prop.id == XProperty.GAMER_PUID;
    });

    return PUID;
  }

  get getHostXUID(): Xuid {
    let XUID: Xuid = undefined;

    if (this.HasProperties()) {
      const PUID = this.propertyPUID;

      if (PUID) {
        if (PUID.getData().byteLength == 8) {
          XUID = new Xuid(
            PUID.getData().readBigUInt64BE().toString(16).padStart(16, '0'),
          );
        } else {
          this._logger.error('Corrupt PUID!');
        }
      }
    }

    if (!XUID) {
      XUID = this?.xuid;
    }

    return XUID;
  }

  HasProperties() {
    return this.properties.length == 0 ? false : true;
  }

  HasContexts() {
    return this.context.size == 0 ? false : true;
  }

  getPropertiesTable() {
    const table = new Table({
      columns: [
        {
          name: `column1`,
          title: 'Name',
          alignment: 'center',
        },
        {
          name: `column2`,
          title: 'Type',
          alignment: 'center',
        },
        {
          name: `column3`,
          title: 'ID',
          alignment: 'center',
        },
        {
          name: `column4`,
          title: 'Data Type',
          alignment: 'center',
        },
        {
          name: `column5`,
          title: 'Size',
          alignment: 'center',
        },
        {
          name: `column6`,
          title: 'Scope',
          alignment: 'center',
        },
        {
          name: `column7`,
          title: 'Value',
          alignment: 'center',
        },
      ],
    });

    return table;
  }

  PrettyPrintPropertiesTable() {
    const properties: Array<Property> = this.propertiesComplete;

    const table = this.getPropertiesTable();

    properties.forEach((prop) => {
      table.addRow(
        {
          column1: prop.getFriendlyName(),
          column2: `${prop.getType() == X_USER_DATA_TYPE.CONTEXT ? 'Context' : 'Property'}`,
          column3: `0x${prop.getIDHexString()}`,
          column4: `${prop.getTypeString()}`,
          column5: `${prop.getSizeFromType()}`,
          column6: `${prop.isSystemProperty() ? 'System' : 'Custom'}`,
          column7: prop.getParsedDataHex(),
        },
        { color: `${prop.isSystemProperty() ? 'blue' : 'magenta'}` },
      );
    });

    table.printTable();
  }

  PrettyPrintPropertiesAndContextsUpdateTable(
    props: Array<Property>,
    ctxs: Array<{ contextId: number; value: number }>,
  ) {
    // Convert contexts to properties class
    const contexts: Array<Property> = ctxs.map((context) => {
      const serialized_context: string = Property.SerializeContextToBase64(
        Number(`0x${context.contextId.toString(16)}`),
        context.value,
      );

      return new Property(serialized_context);
    });

    const table = this.getPropertiesTable();

    table.table.columns.find((col) => col.title === 'Value').title =
      'New Value';

    table.addColumn({
      name: `column8`,
      title: 'Old Value',
      alignment: 'center',
    });

    table.addColumn({
      name: `column9`,
      title: 'State',
      alignment: 'center',
    });

    let num_prop_added = 0;
    let num_prop_updated = 0;

    let num_ctx_added = 0;
    let num_ctx_updated = 0;

    props.forEach((entry) => {
      const prop_index = this.props.properties.findIndex(
        (prop) => prop.id == entry.id,
      );

      let updated_property = false;
      let added_property = false;
      let old_prop: Property;

      // If entry already exists then we are updating, otherwise adding.
      if (prop_index != -1) {
        old_prop = this.props.properties[prop_index];

        // Existing property data changed
        if (!entry.getData().equals(old_prop.getData())) {
          updated_property = true;
          num_prop_updated++;
        }
      } else {
        added_property = true;
        num_prop_added++;
      }

      if (updated_property) {
        table.addRow(
          {
            column1: entry.getFriendlyName(),
            column2: `${entry.getType() == X_USER_DATA_TYPE.CONTEXT ? 'Context' : 'Property'}`,
            column3: `0x${entry.getIDHexString()}`,
            column4: `${entry.getTypeString()}`,
            column5: `${entry.getSizeFromType()}`,
            column6: `${entry.isSystemProperty() ? 'System' : 'Custom'}`,
            column7: entry.getParsedDataHex(),
            column8: old_prop.getParsedDataHex(),
            column9: 'Updated',
          },
          { color: `${entry.isSystemProperty() ? 'blue' : 'magenta'}` },
        );
      } else if (added_property) {
        table.addRow(
          {
            column1: entry.getFriendlyName(),
            column2: `${entry.getType() == X_USER_DATA_TYPE.CONTEXT ? 'Context' : 'Property'}`,
            column3: `0x${entry.getIDHexString()}`,
            column4: `${entry.getTypeString()}`,
            column5: `${entry.getSizeFromType()}`,
            column6: `${entry.isSystemProperty() ? 'System' : 'Custom'}`,
            column7: entry.getParsedDataHex(),
            column8: 'N/A',
            column9: 'Added',
          },
          { color: `${entry.isSystemProperty() ? 'blue' : 'magenta'}` },
        );
      }
    });

    contexts.forEach((entry) => {
      const context_id = entry.getID().toString(16); // without padding

      let updated_context = false;
      let added_context = false;
      let old_ctx: Property;

      if (this.context.has(context_id)) {
        const context_value = this.context.get(context_id);

        const serialized_context: string = Property.SerializeContextToBase64(
          entry.getID(),
          context_value,
        );

        old_ctx = new Property(serialized_context);

        // Existing context data changed
        if (!entry.getData().equals(old_ctx.getData())) {
          updated_context = true;
          num_ctx_updated++;
        }
      } else {
        added_context = true;
        num_ctx_added++;
      }

      if (updated_context) {
        table.addRow(
          {
            column1: entry.getFriendlyName(),
            column2: `${entry.getType() == X_USER_DATA_TYPE.CONTEXT ? 'Context' : 'Property'}`,
            column3: `0x${entry.getIDHexString()}`,
            column4: `${entry.getTypeString()}`,
            column5: `${entry.getSizeFromType()}`,
            column6: `${entry.isSystemProperty() ? 'System' : 'Custom'}`,
            column7: entry.getParsedDataHex(),
            column8: old_ctx.getParsedDataHex(),
            column9: 'Updated',
          },
          { color: `${entry.isSystemProperty() ? 'blue' : 'magenta'}` },
        );
      } else if (added_context) {
        table.addRow(
          {
            column1: entry.getFriendlyName(),
            column2: `${entry.getType() == X_USER_DATA_TYPE.CONTEXT ? 'Context' : 'Property'}`,
            column3: `0x${entry.getIDHexString()}`,
            column4: `${entry.getTypeString()}`,
            column5: `${entry.getSizeFromType()}`,
            column6: `${entry.isSystemProperty() ? 'System' : 'Custom'}`,
            column7: entry.getParsedDataHex(),
            column8: 'N/A',
            column9: 'Added',
          },
          { color: `${entry.isSystemProperty() ? 'blue' : 'magenta'}` },
        );
      }
    });

    const total_added = num_prop_added + num_ctx_added;
    const total_updated = num_prop_updated + num_ctx_updated;

    if (total_added || total_updated) {
      table.printTable();
    }
  }
}
