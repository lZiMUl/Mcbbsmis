import { Plugin } from '@lzimul/mcbbsmis-plugin-sdk'
import type {
    IListenInterceptEvent,
    IPluginContext,
    ISendDanmaku,
    ISendInterceptEvent
} from '@lzimul/mcbbsmis-plugin-sdk';

type TDisposer = () => void;

type TDanmakuReplyRule = {
    keyword: string;
    reply: string;
};

const DANMAKU_REPLY_RULES: TDanmakuReplyRule[] = [
    { keyword: '什么客户端', reply: '这是 ABC客户端' },
    { keyword: '什么版本', reply: '这是 1.0.0版本' }
];

/**
 * Example Mcbbsmis plugin.
 *
 * Demonstrates the plugin lifecycle, tool registration, send/listen
 * interception and keyword replies to incoming danmaku.
 */
export default class MyPlugin extends Plugin {
    private disposeSend: TDisposer | undefined = void 0;
    private disposeListen: TDisposer | undefined = void 0;
    private disposeDanmaku: TDisposer | undefined = void 0;

    onLoad(context: IPluginContext): void {
        context.logger.info(`[${context.name}] loaded`);
    }

    onEnable(context: IPluginContext): void {
        // Expose a tool that can be executed by the host.
        context.tools.register({
            name: 'example.ping',
            description: 'Return pong together with the plugin version',
            execute: () => ({
                message: 'pong',
                plugin: context.name,
                version: context.version
            })
        });

        // Intercept outbound sends (Minecraft messages/commands/action bars and danmaku).
        this.disposeSend = context.intercept.send((event: ISendInterceptEvent) => {
            if (event.target === 'message' && event.content.includes('forbidden')) {
                return { cancel: true };
            }
            if (event.target === 'command' && event.content === 'say hi') {
                return { content: 'say hello' };
            }
        });

        // Intercept inbound listens (Minecraft chat, Bilibili live events and keyword events).
        this.disposeListen = context.intercept.listen(
            (event: IListenInterceptEvent) => {
                if (event.source === 'minecraft' && event.event === 'chat') {
                    const data: { message?: string } | undefined = event.data as
                        { message?: string } | undefined;
                    context.logger.debug(`minecraft chat: ${data?.message ?? ''}`);
                }
            }
        );

        // Listen to incoming danmaku and reply to keyword triggers. The host drops
        // danmaku blocked by the configured danmaku/user blacklists before notifying
        // plugins; checking here as well keeps the example explicit and safe.
        this.disposeDanmaku = context.danmaku.on((danmaku: ISendDanmaku) => {
            const blockedByUser: boolean = context.configs.user.isBlocked(
                danmaku.uname
            );
            const blockedByDanmaku: boolean = context.configs.danmaku.isBlocked(
                danmaku.danmu
            );
            if (blockedByUser || blockedByDanmaku) {
                return;
            }
            context.logger.info(`danmaku from ${danmaku.uname}: ${danmaku.danmu}`);
            DANMAKU_REPLY_RULES.filter((rule: TDanmakuReplyRule): boolean =>
                danmaku.danmu.includes(rule.keyword)
            ).forEach((rule: TDanmakuReplyRule): void => {
                void context.danmaku.send(rule.reply);
            });
        });
    }

    onDisable(context: IPluginContext): void {
        // The host also cleans up everything scoped to this plugin; calling the
        // disposers here keeps the example explicit and works on manual reload.
        if (this.disposeDanmaku) {
            this.disposeDanmaku();
            this.disposeDanmaku = void 0;
        }
        if (this.disposeListen) {
            this.disposeListen();
            this.disposeListen = void 0;
        }
        if (this.disposeSend) {
            this.disposeSend();
            this.disposeSend = void 0;
        }
        context.logger.info(`[${context.name}] disabled`);
    }

    onUnload(context: IPluginContext): void {
        context.logger.info(`[${context.name}] unloaded`);
    }
}
