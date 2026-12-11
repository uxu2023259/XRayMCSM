import { io, Socket, SocketOptions, ManagerOptions } from "socket.io-client";
import { RemoteServiceConfig } from "./entity_interface";
import { logger } from "../service/log";
import RemoteRequest from "../service/remote_command";
import { InstanceStreamListener, removeTrail } from "mcsmanager-common";
import { systemConfig } from "../setting";

export default class RemoteService {
  public static readonly STATUS_OK = 200;
  public static readonly STATUS_ERR = 500;

  public uuid: string = "";
  public available: boolean = false;
  public socket?: Socket;
  public readonly instanceStream = new InstanceStreamListener();
  public config: RemoteServiceConfig;
  public realUrl: string = "";

  constructor(uuid: string, config: RemoteServiceConfig) {
    this.uuid = uuid;
    this.config = config;
  }

  private getDaemonInfo() {
    return `Name: ${this.config.remarks} | ID: ${this.uuid} | URL: ${this.realUrl}`;
  }

  public connect(connectOpts?: Partial<SocketOptions & ManagerOptions>) {
    if (connectOpts) this.config.connectOpts = connectOpts;
    // Start the formal connection to the remote Socket program
    let addr = `ws://${this.config.ip}:${this.config.port}`;
    if (this.config.ip.indexOf("wss://") === 0 || this.config.ip.indexOf("ws://") === 0) {
      addr = `${this.config.ip}:${this.config.port}`;
    }
    if (systemConfig?.ssl) {
      addr = addr.replace("ws://", "wss://");
    }
    this.realUrl = addr;

    const daemonInfo = this.getDaemonInfo();

    if (this.available) {
      logger.info(`${"用户发起重连已可用状态的远程节点，正在重置连接通道"}:${daemonInfo}`);
      this.disconnect();
    }

    // prevent duplicate registration of events
    if (this.socket && this.socket.hasListeners("connect")) {
      logger.info(`${"用户发起重复连接请求，现进行重置连接配置"}:${daemonInfo}`);
      return this.refreshReconnect();
    }

    logger.info(`${"正在尝试连接远程节点"}:${daemonInfo}`);
    this.socket = io(this.realUrl, {
      ...this.config.connectOpts,
      path: removeTrail(this.config.prefix, "/") + "/socket.io"
    });

    // register built-in events
    this.socket.on("connect", async () => {
      logger.info(`远程节点 ${daemonInfo} 已连接`);
      await this.onConnect();
    });
    this.socket.on("disconnect", async () => {
      logger.info(`远程节点 ${daemonInfo} 已断开`);
      await this.onDisconnect();
    });
    this.socket.on("connect_error", async (error: Error) => {
      await this.onDisconnect();
    });
  }

  public async setLanguage(language?: string) {
    if (!language) language = "zh_cn";
    logger.info(
      `设置节点语言 (${this.config.ip}:${this.config.port}/${
        this.config.remarks
      }) language: ${language}`
    );
    return await new RemoteRequest(this).request("info/setting", {
      language
    });
  }

  // This function is used to verify the identity. It only needs to be verified once.
  // This function will be executed automatically after the connection event is triggered.
  // Generally, there is no need to execute it manually.
  public async auth(key?: string) {
    if (key) this.config.apiKey = key;
    const daemonInfo = this.getDaemonInfo();
    try {
      const res = await new RemoteRequest(this).request("auth", this.config.apiKey, 5000, true);
      if (res === true) {
        this.available = true;
        await this.setLanguage();
        logger.info(`远程节点 ${daemonInfo} 密钥验证通过`);
        return true;
      }
      this.available = false;
      logger.warn(`远程节点 ${daemonInfo} 密钥验证拒绝`);
      return false;
    } catch (error: any) {
      logger.warn(`远程节点 ${daemonInfo} 密钥验证错误`);
      logger.warn(error);
      return false;
    }
  }

  public emit(event: string, data?: any) {
    return this.socket?.emit(event, data);
  }

  private async onDisconnect() {
    this.available = false;
  }

  private async onConnect() {
    // this.available = true; Note: Connected is not auth;
    return await this.auth(this.config.apiKey);
  }

  disconnect() {
    if (this.socket) {
      const daemonInfo = this.getDaemonInfo();
      logger.info(`主动断开远程节点 ${daemonInfo} `);
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket.close();
      delete this.socket;
    }
    this.socket = undefined;
    this.available = false;
  }

  refreshReconnect() {
    this.disconnect();
    this.connect();
  }
}
