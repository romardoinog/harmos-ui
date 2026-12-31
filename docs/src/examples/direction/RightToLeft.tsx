import {
  DirectionProvider,
  Slider,
  Tab,
  TabPanel,
  Tabs,
} from "@romardoinog/harmos-ui";

export default function RightToLeft() {
  return (
    <DirectionProvider direction="rtl">
      <div dir="rtl" lang="ar" className="flex w-full max-w-sm flex-col gap-6">
        <Slider label="الصوت" defaultValue={40} showValue />
        <Tabs
          aria-label="المهام"
          defaultValue="day"
          tabs={
            <>
              <Tab value="day" label="اليوم" />
              <Tab value="week" label="الأسبوع" />
            </>
          }
        >
          <TabPanel value="day">ثلاث مهام اليوم</TabPanel>
          <TabPanel value="week">تسع مهام هذا الأسبوع</TabPanel>
        </Tabs>
      </div>
    </DirectionProvider>
  );
}
