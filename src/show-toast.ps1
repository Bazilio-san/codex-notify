$ErrorActionPreference = 'Stop'
$null = [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime]
$null = [Windows.UI.Notifications.ToastNotification, Windows.UI.Notifications, ContentType = WindowsRuntime]
$document = [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime]::new()
$document.LoadXml(@'
<toast>
  <visual>
    <binding template="ToastGeneric">
      <text></text>
      <text></text>
      <image placement="appLogoOverride" />
      <group>
        <subgroup>
          <text hint-style="base">Codex</text>
        </subgroup>
      </group>
    </binding>
  </visual>
</toast>
'@)
$fields = $document.GetElementsByTagName('text')
$document.GetElementsByTagName('image').Item(0).SetAttribute('src', $env:CODEX_TOAST_ICON)
$null = $fields.Item(0).AppendChild($document.CreateTextNode($env:CODEX_TOAST_TITLE))
$null = $fields.Item(1).AppendChild($document.CreateTextNode($env:CODEX_TOAST_MESSAGE))
$appId = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'
$notifier = [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($appId)
$notifier.Show([Windows.UI.Notifications.ToastNotification]::new($document))
