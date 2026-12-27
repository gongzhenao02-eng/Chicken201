$ErrorActionPreference="Stop"
$repository=Join-Path $HOME ".m2/repository"
$libraries=Get-ChildItem -Path "$repository/com/fasterxml/jackson/core","$repository/org/springframework/spring-web","$repository/org/springframework/spring-core","$repository/org/springframework/spring-jcl","$repository/org/springframework/spring-context" -Filter '*.jar' -File -Recurse
$libraries+=Get-ChildItem -Path "$repository/org/springframework/spring-jdbc","$repository/org/springframework/spring-tx","$repository/org/springframework/spring-beans","$repository/org/springframework/security/spring-security-core" -Filter '*.jar' -Recurse
$cp="server/target/classes;build/arcade-check;"+($libraries.FullName -join ';')
$javaHome=$env:JAVA_HOME
if(!$javaHome){$javaHome="D:\PyCharm 2026.2.1\jbr"}
& "$javaHome/bin/javac.exe" -encoding UTF-8 -cp $cp -d build/arcade-check tests/arcade/MatchChecks.java tests/arcade/SharedChecks.java
if($LASTEXITCODE){exit $LASTEXITCODE}
& "$javaHome/bin/java.exe" -cp $cp campus.MatchChecks
if($LASTEXITCODE){exit $LASTEXITCODE}
& "$javaHome/bin/java.exe" -cp $cp campus.SharedChecks
exit $LASTEXITCODE
