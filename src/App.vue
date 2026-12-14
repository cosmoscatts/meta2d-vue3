<script setup lang="ts">
defineOptions({ name: 'App' });

createPrimaryColor('purple');

const { visible } = usePreview();

const isViewMounted = useMounted();
provide('isViewMounted', isViewMounted);
</script>

<template>
  <div h-screen w-screen bg-base flex="~ col">
    <Header lt-lg:hidden />

    <div grid="~ cols-6" lt-lg:hidden>
      <div col-span-1 h="[calc(100vh-80px)]">
        <SideBar />
      </div>
      <ContextMenu>
        <div col-span-4 border-x="1 solid" border-base bg-hex-fbfbff dark:bg-hex-182033 h="[calc(100vh-80px)]">
          <!-- 隐藏时保留尺寸，避免主画布在预览期间被重绘为 0 × 0。 -->
          <View :class="{ invisible: visible }" />
        </div>
      </ContextMenu>
      <div col-span-1 h="[calc(100vh-80px)]" px-10px>
        <Props />
      </div>
    </div>

    <div lg:hidden h="[calc(100vh-30px)]" flex justify-center items-center op-50 font-bold text-4xl>
      请将窗口放大
    </div>

    <Footer />
  </div>
</template>
