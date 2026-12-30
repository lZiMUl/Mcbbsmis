import { Plugin } from '@lzimul/mcbbsmis-plugin-sdk';
import type {
    IListenInterceptEvent,
    IPlugin,
    IPluginContext
} from '@lzimul/mcbbsmis-plugin-sdk';

/**
 * Example Mcbbsmis plugin.
 *
 * Demonstrates the plugin lifecycle with a simple live-room welcome: when a
 * viewer joins the Bilibili live room, send a welcome danmaku.
 */
export default class MyPlugin extends Plugin implements IPlugin {
    private disposeListen: (() => void) | undefined = void 0;

    public onLoad(context: IPluginContext): void {
        context.system.logger.info(`[${context.info.name}] loaded`);
    }

    public onEnable(context: IPluginContext): void {
        this.disposeListen = context.intercept.listen(
            (event: IListenInterceptEvent): void => {
                if (event.source !== 'bilibili' || event.event !== 'USER_JOIN') {
                    return;
                }
                const data: { uname?: string } | undefined = event.data as { uname?: string } | undefined;
                const uname: string | undefined = data?.uname;
                if (typeof uname !== 'string' || uname.trim() === '') {
                    return;
                }
                const message: string = `欢迎 ${uname} 进入直播间`;
                context.system.logger.info(message);
                void context.message.danmaku.send(message);
            }
        );
    }

    public onDisable(context: IPluginContext): void {
        if (this.disposeListen) {
            this.disposeListen();
            this.disposeListen = void 0;
        }
        context.system.logger.info(`[${context.info.name}] disabled`);
    }

    public onUnload(context: IPluginContext): void {
        context.system.logger.info(`[${context.info.name}] unloaded`);
    }
}
